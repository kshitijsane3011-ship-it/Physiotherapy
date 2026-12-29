import { useEffect, useState } from 'react';
import { fetchProtectedMedia } from '@/services/api';

interface Props {
  endpoint: string;
  token: string;
  poster?: string;
}

export function SecureVideoPlayer({
  endpoint,
  token,
  poster
}: Props) {

  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {

    let active = true;
    let objectUrl = '';

    setSource('');
    setError('');
    setLoading(true);

    if (!token) {
      setError('Please login again.');
      setLoading(false);
      return;
    }

    if (endpoint.startsWith('blob:')) {
      setSource(endpoint);
      setLoading(false);
      return;
    }

    fetchProtectedMedia(endpoint, token)
      .then(url => {

        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;
        setSource(url);
        setLoading(false);

      })
      .catch(err => {

        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load video.'
        );

        setLoading(false);

      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [endpoint, token]);

  if (loading) {
    return (
      <div className="rounded-lg bg-black text-white p-10 text-center">
        Loading exercise video...
      </div>
    );
  }

  if (error) {
    return <p role="alert" className="text-red-600">{error}</p>;
  }

  return (
    <video
      key={source}
      className="w-full max-h-96 rounded-lg bg-black"
      src={source}
      poster={poster}
      controls
      playsInline
      preload="metadata"
      onError={() => setError('Unable to play this video.')}
    />
  );
}
