import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink, Loader2, AlertCircle } from 'lucide-react';

interface ResolvedPlace {
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
}

interface TextSearchPlaceResult {
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: { lat: () => number; lng: () => number } | null;
}

interface TextSearchResponse {
  places?: TextSearchPlaceResult[];
}

const isQuotaError = (err: unknown): boolean => {
  const text = err instanceof Error ? err.message : String(err ?? '');
  return (
    text.includes('429') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QuotaExceeded')
  );
};

interface MapViewportProps {
  query: string;
  onResolved: (place: ResolvedPlace | null) => void;
  onStatus: (state: { loading: boolean; error: string | null }) => void;
}

const LocationSearchLayer: React.FC<MapViewportProps> = ({ query, onResolved, onStatus }) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  const onResolvedRef = useRef(onResolved);
  const onStatusRef = useRef(onStatus);
  onResolvedRef.current = onResolved;
  onStatusRef.current = onStatus;

  const lastFetchedKeyRef = useRef<string>('');
  const inFlightRef = useRef<{ key: string; promise: Promise<ResolvedPlace | null> } | null>(null);

  useEffect(() => {
    const cleanQuery = query.trim();
    if (!placesLib || !map || !cleanQuery) return;
    if (lastFetchedKeyRef.current === cleanQuery) return;

    let cancelled = false;
    onStatusRef.current({ loading: true, error: null });

    let promise: Promise<ResolvedPlace | null>;
    if (inFlightRef.current && inFlightRef.current.key === cleanQuery) {
      promise = inFlightRef.current.promise;
    } else {
      promise = placesLib.Place.searchByText({
        textQuery: cleanQuery,
        fields: ['displayName', 'formattedAddress', 'location'],
        maxResultCount: 1,
        language: 'en',
        region: 'in',
      }).then((res: TextSearchResponse) => {
        const first = res?.places?.[0];
        if (!first?.location) return null;
        return {
          displayName: first.displayName || cleanQuery,
          formattedAddress: first.formattedAddress || cleanQuery,
          location: {
            lat: first.location.lat(),
            lng: first.location.lng(),
          },
        };
      });
      inFlightRef.current = { key: cleanQuery, promise };
    }

    void promise
      .then((result) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = cleanQuery;
        inFlightRef.current = null;
        if (!result) {
          setResolved(null);
          onResolvedRef.current(null);
          onStatusRef.current({ loading: false, error: 'Location not found on Google Maps.' });
          return;
        }
        setResolved(result);
        setInfoOpen(true);
        onResolvedRef.current(result);
        onStatusRef.current({ loading: false, error: null });
        map.panTo(result.location);
        map.setZoom(12);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = cleanQuery;
        inFlightRef.current = null;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Places text search error:', err);
        onStatusRef.current({
          loading: false,
          error: 'Unable to load location details from Google Maps right now.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [map, placesLib, query]);

  if (!resolved) return null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={resolved.location}
        title={resolved.displayName}
        onClick={() => setInfoOpen(true)}
      >
        <Pin background="#4f46e5" borderColor="#312e81" glyphColor="#ffffff" scale={1.1} />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-slate-900 space-y-1">
            <div className="text-xs font-bold leading-snug">{resolved.displayName}</div>
            <div className="text-[11px] text-slate-600 leading-snug">
              {resolved.formattedAddress}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface LocationMapProps {
  primaryLocation: string;
  preferredLocations?: string[];
}

export const LocationMap: React.FC<LocationMapProps> = ({
  primaryLocation,
  preferredLocations = [],
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const selectableLocations = [
    { label: 'Base Location', query: primaryLocation },
    ...preferredLocations
      .filter((loc) => !/remote|hybrid/i.test(loc))
      .slice(0, 3)
      .map((loc) => ({ label: loc.split(',')[0].trim(), query: loc })),
  ].filter((item) => Boolean(item.query?.trim()));

  const [selectedQuery, setSelectedQuery] = useState<string>(primaryLocation);
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [status, setStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });

  useEffect(() => {
    setSelectedQuery(primaryLocation);
  }, [primaryLocation]);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    resolvedPlace?.formattedAddress || selectedQuery
  )}`;

  if (!apiKey) {
    return (
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Location map is temporarily unavailable.</span>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 shadow-lg shadow-slate-200/60 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
          <div>
            <h4 className="text-sm font-bold text-slate-900">Location</h4>
            <p className="text-xs text-slate-600">
              {resolvedPlace?.formattedAddress || selectedQuery}
            </p>
          </div>
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-indigo-600 text-xs font-semibold transition shadow-xs"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {selectableLocations.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {selectableLocations.map((item) => {
            const isActive = selectedQuery === item.query;
            return (
              <button
                key={item.label + item.query}
                type="button"
                onClick={() => setSelectedQuery(item.query)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition border ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="relative w-full h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        {status.loading && (
          <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200 text-[11px] font-medium text-slate-700 shadow-sm">
            <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
            <span>Locating…</span>
          </div>
        )}

        {status.error && (
          <div className="absolute bottom-3 left-3 right-3 z-10 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50/95 border border-amber-200 text-amber-900 text-xs shadow-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{status.error}</span>
          </div>
        )}

        <APIProvider apiKey={apiKey} libraries={['places', 'marker']} language="en" region="IN">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={{ lat: 0, lng: 0 }}
            defaultZoom={2}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            style={{ width: '100%', height: '100%' }}
          >
            <LocationSearchLayer
              query={selectedQuery}
              onResolved={setResolvedPlace}
              onStatus={setStatus}
            />
          </GoogleMap>
        </APIProvider>
      </div>
    </div>
  );
};
