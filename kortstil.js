// The map's look. Streets, water and parks come from OpenFreeMap, the houses from the data.
import * as maplibregl from './maplibre-gl.mjs';

maplibregl.setWorkerUrl(new URL('./maplibre-gl-worker.mjs', import.meta.url).href);

const F = { grund: '#f1f2f2', park: '#e4e9e2', vand: '#d5dfe5', gade: '#ffffff', skinne: '#e3e5e6', navn: '#4d5255' };
const tom = { type: 'geojson', data: { type: 'FeatureCollection', features: [] } };
const STORE = ['motorway', 'trunk', 'primary', 'secondary'];
const klasse = (stor, mellem, lille, sti) => ['match', ['get', 'class'], STORE, stor, 'tertiary', mellem, ['minor', 'busway'], lille, sti];
const er = (...k) => ['in', ['get', 'class'], ['literal', k]];
const lag = (id, type, source, rest = {}) => ({ id, type, source, ...rest });
const omt = (id, type, lagnavn, rest) => lag(id, type, 'omt', { 'source-layer': lagnavn, ...rest });

export function nytKort(container, { center, zoom, huse, farver }) {
  const style = {
    version: 8,
    'font-faces': { Skrift: new URL('./fonts/special-gothic.woff2', import.meta.url).href },
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      huse: { type: 'geojson', data: huse },
      daterede: tom, aarstal: tom, valgt: tom, her: tom,
    },
    layers: [
      lag('grund', 'background', undefined, { paint: { 'background-color': F.grund } }),
      omt('park', 'fill', 'park', { paint: { 'fill-color': F.park } }),
      omt('groent', 'fill', 'landcover', { filter: er('grass', 'wood'), paint: { 'fill-color': F.park } }),
      omt('vand', 'fill', 'water', { paint: { 'fill-color': F.vand } }),
      omt('skinner', 'line', 'transportation', { filter: ['all', er('rail'), ['!=', ['get', 'brunnel'], 'tunnel']], paint: { 'line-color': F.skinne, 'line-width': 1 } }),
      omt('gader', 'line', 'transportation', {
        filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'brunnel'], 'tunnel'], er(...STORE, 'tertiary', 'minor', 'busway', 'service', 'path', 'track')],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': F.gade, 'line-width': ['interpolate', ['exponential', 1.8], ['zoom'], 14, klasse(3, 2, 1.4, 0.4), 18, klasse(40, 28, 20, 4)] },
      }),
      lag('hus-uden', 'fill', 'huse', { filter: ['!', ['get', 'vis']], paint: { 'fill-color': farver.uden } }),
      lag('hus', 'fill', 'huse', { filter: ['get', 'vis'], paint: { 'fill-color': farver.hus } }),
      lag('hus-kant', 'line', 'huse', { filter: ['get', 'vis'], paint: { 'line-color': farver.kant, 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 0.5, 18, 1] } }),
      lag('daterede', 'fill', 'daterede', { paint: { 'fill-color': farver.udtryk } }),
      lag('daterede-kant', 'line', 'daterede', { paint: { 'line-color': farver.datkant, 'line-width': 0.75 } }),
      lag('valgt', 'line', 'valgt', { layout: { 'line-join': 'round' }, paint: { 'line-color': farver.ink, 'line-width': 3 } }),
      omt('gadenavn', 'symbol', 'transportation_name', {
        minzoom: 15, filter: er(...STORE, 'tertiary', 'minor'),
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-field': ['get', 'name'], 'text-font': ['Skrift'], 'text-size': ['interpolate', ['linear'], ['zoom'], 15, 11, 18, 15], 'text-letter-spacing': 0.01 },
        paint: { 'text-color': F.navn, 'text-halo-color': F.gade, 'text-halo-width': 1.2 },
      }),
      lag('aarstal', 'symbol', 'aarstal', {
        layout: { 'text-field': ['to-string', ['get', 'aar']], 'text-font': ['Skrift'], 'text-size': 13, 'text-rotate': ['get', 'drejet'], 'text-rotation-alignment': 'map', 'text-allow-overlap': true },
        paint: { 'text-color': ['case', ['<', ['get', 'aar'], farver.lyst], '#ffffff', farver.ink] },
      }),
      lag('her-omkring', 'circle', 'her', { paint: { 'circle-color': farver.ink, 'circle-opacity': 0.08, 'circle-radius': 0 } }),
      lag('her', 'circle', 'her', { paint: { 'circle-radius': 7, 'circle-color': farver.ink, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 3 } }),
    ],
  };
  delete style.layers[0].source;
  const kort = new maplibregl.Map({ container, style, center, zoom, minZoom: 12.5, maxZoom: 19, attributionControl: false, dragRotate: false, pitchWithRotate: false });
  kort.touchZoomRotate.disableRotation();
  // The houses are there as soon as the style is read; the streets may come later, or not.
  return new Promise((klar) => { kort.once('style.load', () => klar(kort)); });
}
