import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import fs from 'fs';
import { join } from 'path';
import sharp from 'sharp';

@Injectable()
export class UploadService {
  private s3Client?: S3Client;

  constructor(private readonly configService?: ConfigService) {}

  private getR2Config() {
    const accountId = (
      this.configService?.get<string>('R2_ACCOUNT_ID') ||
      process.env.R2_ACCOUNT_ID ||
      ''
    )
      .replace(/["']/g, '')
      .trim();

    const accessKeyId = (
      this.configService?.get<string>('R2_ACCESS_KEY_ID') ||
      process.env.R2_ACCESS_KEY_ID ||
      ''
    )
      .replace(/["']/g, '')
      .trim();

    const secretAccessKey = (
      this.configService?.get<string>('R2_SECRET_ACCESS_KEY') ||
      process.env.R2_SECRET_ACCESS_KEY ||
      ''
    )
      .replace(/["']/g, '')
      .trim();

    const bucketName = (
      this.configService?.get<string>('R2_BUCKET_NAME') ||
      process.env.R2_BUCKET_NAME ||
      'fashionfriday-assets'
    )
      .replace(/["']/g, '')
      .trim();

    const publicUrl = (
      this.configService?.get<string>('R2_PUBLIC_URL') ||
      process.env.R2_PUBLIC_URL ||
      ''
    )
      .replace(/["']/g, '')
      .trim()
      .replace(/\/+$/, '');

    return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl };
  }

  private getR2Client(): { client: S3Client; bucketName: string; publicUrl: string } {
    const { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl } = this.getR2Config();

    if (!accountId || !accessKeyId || !secretAccessKey || !publicUrl) {
      throw new InternalServerErrorException(
        'Cloudflare R2 is not configured in environment variables. Upload aborted.',
      );
    }

    if (!this.s3Client) {
      this.s3Client = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    }

    return { client: this.s3Client, bucketName, publicUrl };
  }

  async uploadFile(file: Express.Multer.File, slug?: string, folder?: string): Promise<string> {
    let processedBuffer = file.buffer;
    let fileExtension = file.originalname.split('.').pop() || 'bin';
    let contentType = file.mimetype;

    // Convert images to lossless WebP without degrading quality
    if (contentType.startsWith('image/')) {
      try {
        if (folder === 'brands' || folder === 'brand-logos') {
          // Brand logos: 1:1 square ratio with transparent padding so logos are never cropped
          processedBuffer = await sharp(file.buffer)
            .resize({
              width: 800,
              height: 800,
              fit: 'contain',
              withoutEnlargement: true,
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .webp({ lossless: true })
            .toBuffer();
          fileExtension = 'webp';
          contentType = 'image/webp';
        } else if (folder === 'affiliates/logos') {
          // Affiliate header logos: compact horizontal PNG with transparency preserved
          // (PNG ensures compatibility with next/og Satori social preview cards as well as browsers)
          const pipeline = sharp(file.buffer).rotate();
          try {
            processedBuffer = await pipeline
              .trim({ threshold: 10 })
              .resize({
                width: 600,
                height: 200,
                fit: 'inside',
                withoutEnlargement: true,
              })
              .png({ compressionLevel: 9 })
              .toBuffer();
          } catch {
            processedBuffer = await sharp(file.buffer)
              .rotate()
              .resize({
                width: 600,
                height: 200,
                fit: 'inside',
                withoutEnlargement: true,
              })
              .png({ compressionLevel: 9 })
              .toBuffer();
          }
          fileExtension = 'png';
          contentType = 'image/png';
        } else if (folder === 'brands/backgrounds' || folder === 'brand-backgrounds') {
          // Brand card background images: 3:4 portrait/card cover optimized as compact WebP
          processedBuffer = await sharp(file.buffer)
            .resize({
              width: 900,
              height: 1200,
              fit: 'cover',
              position: 'center',
              withoutEnlargement: true,
            })
            .webp({ quality: 82, effort: 5 })
            .toBuffer();
          fileExtension = 'webp';
          contentType = 'image/webp';
        } else if (folder?.startsWith('campaigns')) {
          let width = 900;
          let height = 1200;

          if (folder === 'campaigns/home-carousel') {
            width = 800;
            height = 1200; // 2:3
          } else if (folder === 'campaigns/products-list') {
            width = 1600;
            height = 1000; // 8:5 (Matches web app catalogue card size)
          } else if (folder === 'campaigns/trending-products') {
            width = 900;
            height = 1200; // 3:4
          } else if (folder === 'campaigns/content-partners') {
            width = 900;
            height = 1500; // 3:5
          } else if (folder === 'campaigns/whatsapp-reviews') {
            width = 800;
            height = 600; // 4:3
          }

          processedBuffer = await sharp(file.buffer)
            .resize({
              width,
              height,
              fit: 'cover',
              position: 'center',
              withoutEnlargement: true,
            })
            .webp({ lossless: true })
            .toBuffer();

          fileExtension = 'webp';
          contentType = 'image/webp';
        } else {
          // Products, WhatsApp reviews & other uploads:
          // Cap max dimensions and use high-quality lossy WebP to prevent CPU/RAM spikes (503/OOM)
          // from full-resolution lossless encoding during multi-image product uploads.
          processedBuffer = await sharp(file.buffer)
            .rotate()
            .resize({
              width: 1600,
              height: 2000,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp({ quality: 85, effort: 4 })
            .toBuffer();
          fileExtension = 'webp';
          contentType = 'image/webp';
        }
      } catch (err) {
        console.error('Failed to optimize image with sharp:', err);
        // Fallback to original buffer
      }
    }

    // Create a unique, clean name based on slug, review counter, or original file name
    let baseName = '';
    const isCampaign = folder?.startsWith('campaigns');
    const timestamp = Date.now();

    if (slug) {
      const cleanSlug = slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      baseName = `${cleanSlug || 'image'}-${timestamp}`;
    } else if (folder === 'whatsapp-reviews') {
      baseName = `review-${timestamp}`;
    } else {
      // Fallback to original file name without extension
      const originalWithoutExt =
        file.originalname.substring(0, file.originalname.lastIndexOf('.')) || file.originalname;
      const cleanOriginal = originalWithoutExt
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      baseName = `${cleanOriginal || 'image'}-${timestamp}`;
    }

    if (!baseName) {
      baseName = `image-${timestamp}`;
    }

    if (isCampaign) {
      baseName = `poster-${baseName}`;
    }

    const fileName = `${baseName}.${fileExtension}`;

    // Construct the final key with an optional folder prefix (e.g. whatsapp-reviews/...)
    const cleanFolder = folder ? folder.split('/').filter(Boolean).join('/') : '';
    const fullPath = cleanFolder ? `${cleanFolder}/${fileName}` : fileName;

    // Upload directly to Cloudflare R2. Strictly NO fallback to local disk storage.
    const { client, bucketName, publicUrl } = this.getR2Client();

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucketName,
          Key: fullPath,
          Body: processedBuffer,
          ContentType: contentType,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );

      return `${publicUrl}/${fullPath}`;
    } catch (error: any) {
      console.error(
        `Cloudflare R2 upload failed (${error?.name || 'Error'}: ${error?.message || 'Unknown'})`,
      );
      throw new InternalServerErrorException(
        `Failed to upload image to Cloudflare: ${error?.message || 'Storage error'}. Image was not saved.`,
      );
    }
  }

  async deleteFile(fileUrl: string): Promise<boolean> {
    try {
      if (!fileUrl || typeof fileUrl !== 'string') {
        return false;
      }

      // Do not delete default placeholder assets
      if (fileUrl.includes('placeholder')) {
        return false;
      }

      // 1. If it's a legacy local upload, remove from disk
      if (fileUrl.includes('/uploads/')) {
        const relativePath = fileUrl.substring(fileUrl.indexOf('/uploads/') + '/uploads/'.length);
        const localPath = join(process.cwd(), 'uploads', relativePath);
        if (fs.existsSync(localPath)) {
          await fs.promises.unlink(localPath);
          return true;
        }
        return false;
      }

      // 2. If it's on Cloudflare R2
      const { client, bucketName, publicUrl } = this.getR2Client();
      let key = '';

      if (publicUrl && fileUrl.startsWith(publicUrl)) {
        key = fileUrl.substring(publicUrl.length).replace(/^\/+/, '');
      } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
        try {
          const parsed = new URL(fileUrl);
          const publicUrlHost = publicUrl ? new URL(publicUrl).hostname : '';
          const isR2Host =
            parsed.hostname === 'r2.dev' ||
            parsed.hostname.endsWith('.r2.dev') ||
            parsed.hostname === 'cloudflarestorage.com' ||
            parsed.hostname.endsWith('.cloudflarestorage.com');

          if ((publicUrlHost && parsed.hostname === publicUrlHost) || isR2Host) {
            key = parsed.pathname.replace(/^\/+/, '');
          }
        } catch {
          // not a valid URL
        }
      } else if (!fileUrl.includes('://')) {
        key = fileUrl.replace(/^\/+/, '');
      }

      if (key) {
        await client.send(
          new DeleteObjectCommand({
            Bucket: bucketName,
            Key: key,
          }),
        );
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to delete file:', fileUrl, error);
      return false; // We just return false rather than throwing, so we don't block DB operations
    }
  }
}
