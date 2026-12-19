import { useEffect, useState } from 'react';

interface PostalPincodeResponse {
  Status?: string;
  PostOffice?: Array<{
    District?: string;
    State?: string;
  }>;
}

/**
 * Looks up district & state from India Post API when a valid 6-digit pincode is entered.
 * Intentionally does NOT auto-fill city — city is always entered manually.
 */
export function usePincodeLookup(
  pincode: string,
  onDetected: (result: { district: string; state: string }) => void,
) {
  const [detectedRegion, setDetectedRegion] = useState('');
  const [isLoadingRegion, setIsLoadingRegion] = useState(false);

  const cleanPincode = pincode.replace(/\D/g, '').slice(0, 6);

  useEffect(() => {
    if (cleanPincode.length !== 6) {
      setDetectedRegion('');
      setIsLoadingRegion(false);
      return;
    }

    let cancelled = false;
    setIsLoadingRegion(true);

    fetch(`https://api.postalpincode.in/pincode/${cleanPincode}`)
      .then((res) => res.json())
      .then((data: PostalPincodeResponse[]) => {
        if (cancelled) {
          return;
        }
        const po = data?.[0]?.Status === 'Success' ? data[0].PostOffice?.[0] : undefined;
        if (po) {
          const district = po.District?.trim() || '';
          const state = po.State?.trim() || '';
          setDetectedRegion(`${district}, ${state}`.replace(/^,\s*|\s*,\s*$/g, '').toUpperCase());
          onDetected({ district, state });
        } else {
          setDetectedRegion('UNKNOWN PINCODE');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetectedRegion('');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingRegion(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanPincode]);

  return { detectedRegion, isLoadingRegion };
}
