import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import '../config/leaflet-icons';

const DEFAULT_CENTER = [10.4806, -66.9036]; // Caracas
const NOMINATIM = 'https://nominatim.openstreetmap.org';

const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`
    );
    if (!res.ok) return '';
    const data = await res.json();
    return data.display_name || '';
  } catch {
    return '';
  }
};

const FlyTo = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 17);
  }, [position, map]);
  return null;
};

const ClickHandler = ({ onPick }) => {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat, e.latlng.lng)
  });
  return null;
};

const AddressPicker = ({ value, onChange }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState('');

  const position = value?.lat && value?.lng ? [value.lat, value.lng] : null;

  const pick = async (lat, lng, knownAddress) => {
    setMsg('');
    const address = knownAddress || (await reverseGeocode(lat, lng));
    onChange({ ...value, address, lat, lng });
    setResults([]);
  };

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setMsg('');
    try {
      const res = await fetch(
        `${NOMINATIM}/search?format=jsonv2&limit=5&countrycodes=ve&accept-language=es&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      setResults(data);
      if (data.length === 0) setMsg('No se encontraron resultados.');
    } catch {
      setMsg('Error al buscar la dirección.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrent = () => {
    setMsg('');
    if (!navigator.geolocation) {
      setMsg('Tu navegador no soporta geolocalización.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await pick(coords.latitude, coords.longitude);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setMsg(
          err.code === 1
            ? 'Permiso de ubicación denegado. Actívalo en tu navegador.'
            : 'No se pudo obtener tu ubicación.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3 text-left">
      <label className="block font-semibold">📍 Dirección de entrega</label>

      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder="Busca tu dirección y pulsa Enter..."
          className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 outline-none focus:border-white/50"
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="px-4 py-3 rounded-xl bg-[var(--primario)] text-white font-semibold disabled:opacity-60"
        >
          {searching ? '...' : '🔍'}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="rounded-xl border border-white/20 bg-[var(--body2)] overflow-hidden">
          {results.map((r) => (
            <li key={r.place_id}>
              <button
                type="button"
                onClick={() => pick(parseFloat(r.lat), parseFloat(r.lon), r.display_name)}
                className="w-full text-left px-4 py-2 text-sm hover:bg-white/10"
              >
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={handleUseCurrent}
        disabled={locating}
        className="w-full px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all disabled:opacity-60"
      >
        {locating ? 'Obteniendo ubicación...' : '🎯 Usar mi ubicación actual'}
      </button>

      {msg && <p className="text-red-400 text-sm">{msg}</p>}

      <MapContainer
        center={position || DEFAULT_CENTER}
        zoom={position ? 17 : 12}
        style={{ width: '100%', height: '280px', borderRadius: '1rem' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={(lat, lng) => pick(lat, lng)} />
        <FlyTo position={position} />
        {position && (
          <Marker
            position={position}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                pick(lat, lng);
              }
            }}
          />
        )}
      </MapContainer>

      <input
        type="text"
        value={value?.address || ''}
        onChange={(e) => onChange({ ...value, address: e.target.value })}
        placeholder="Dirección seleccionada"
        className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 outline-none focus:border-white/50"
      />

      <input
        type="text"
        value={value?.reference || ''}
        onChange={(e) => onChange({ ...value, reference: e.target.value })}
        placeholder="Punto de referencia (piso, casa, edificio...)"
        className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 outline-none focus:border-white/50"
      />
    </div>
  );
};

export default AddressPicker;