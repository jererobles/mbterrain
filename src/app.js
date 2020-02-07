/* eslint-disable max-statements */
import React, {PureComponent} from 'react';
import {render} from 'react-dom';
import DeckGL from '@deck.gl/react';
import {WebMercatorViewport, COORDINATE_SYSTEM, DirectionalLight, LightingEffect} from '@deck.gl/core';
import {load} from '@loaders.gl/core';
import {TileLayer} from '@deck.gl/geo-layers';

import { MapboxLayer } from '@deck.gl/mapbox';
import ReactMapGl, { StaticMap } from 'react-map-gl';
import TerrainLayer from './terrain-layer/terrain-layer';

// Set your mapbox token here
const MAPBOX_TOKEN = 'pk.eyJ1IjoiamVyZWNsZXZlciIsImEiOiJjazR3czJxeHIwZDJpM3FwZ3J3MmRuYmppIn0.9JAPsb3U61MZ2EBbpGS2Ng';

const INITIAL_VIEW_STATE = {
  latitude: 42.332859,
  longitude: -71.045819,
  // latitude: 46.24,
  // longitude: -122.18,
  zoom: 16.5,
  bearing: 140,
  pitch: 60
};

// Constants
// const STREET = 'https://c.tile.openstreetmap.org';
// const SECTIONAL = 'https://wms.chartbundle.com/tms/1.0.0/sec';
const TERRAIN_RGB = 'https://api.mapbox.com/v4/mapbox.terrain-rgb';
const SATELLITE = 'https://api.mapbox.com/v4/mapbox.satellite';

const getTerrainData = ({x, y, z}) => {
  const terrainTile = `${TERRAIN_RGB}/${z}/${x}/${y}.pngraw?access_token=${MAPBOX_TOKEN}`;
  // Some tiles over the ocean may not exist
  // eslint-disable-next-line handle-callback-err
  return load(terrainTile).catch(err => null);
};

const getSurfaceImage = ({x, y, z}) => {
  return `https://stamen-tiles.a.ssl.fastly.net/watercolor/${z}/${x}/${y}.jpg`;
};

const TYPE_GRADE = 'Ground Elevation';
const PROP_HEIGHT = 'Height';
const PROP_ELEVATION = 'Elevation';

const terrainLayer = new TileLayer({
  id: 'loader',
  minZoom: 0,
  maxZoom: 23,
  maxCacheSize: 1000,
  getTileData: getTerrainData,
  renderSubLayers: props => {
    const {bbox, z} = props.tile;

    const viewport = new WebMercatorViewport({
      longitude: (bbox.west + bbox.east) / 2,
      latitude: (bbox.north + bbox.south) / 2,
      zoom: z
    });
    const bottomLeft = viewport.projectFlat([bbox.west, bbox.south]);
    const topRight = viewport.projectFlat([bbox.east, bbox.north]);

    return new TerrainLayer({
      id: props.id,
      coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
      bounds: [bottomLeft[0], bottomLeft[1], topRight[0], topRight[1]],
      // surfaceImage: getSurfaceImage(props.tile),
      terrainImage: props.data,
      // https://docs.mapbox.com/help/troubleshooting/access-elevation-data/#mapbox-terrain-rgb
      // Note - the elevation rendered by this example is greatly exagerated!
      getElevation: (r, g, b) => (r * 65536 + g * 256 + b) / 10 - 10000
    });
  }
});

export default class App extends PureComponent {  
  _onMapLoad(map) {
    window.map = map.target;
    map.target.addLayer(
      {
        'id': '3d-buildings',
        'source': 'boston-buildings',
        'source-layer': 'buildings',
        'type': 'fill-extrusion',
        'minzoom': 12,
        'paint': {
          'fill-extrusion-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            'rgb(255, 100, 100)',
            false
              ? [
                  'case',
                  ['==', ['get', 'Rendering_Type'], TYPE_GRADE],
                  'rgb(212, 197, 165)',
                  'rgb(255, 255, 255)'
                ]
              : 'rgb(240, 240, 240)'
          ],
          'fill-extrusion-height': [
            'case',
            ['boolean', ['feature-state', 'hidden'], false],
            -1,
            [
              'case',
              ['==', ['get', 'Rendering_Type'], TYPE_GRADE],
              false ? ['get', PROP_ELEVATION] : 0,
              ['+', ['get', PROP_HEIGHT], 0]
            ]
          ],
          'fill-extrusion-base': [
            'case',
            ['==', ['get', 'Rendering_Type'], TYPE_GRADE],
            0,
            ['+', ['get', PROP_ELEVATION], 0]
          ],
          'fill-extrusion-opacity': 1
        }
      }
    );
    // map.target.addLayer(
    //   new MapboxLayer({
    //     ...terrainLayer,
    //     type: TileLayer
    //   })
    // );
  }

  render() {

    return (
      <DeckGL
        initialViewState={INITIAL_VIEW_STATE}
        controller={true}
        // layers={[terrainLayer]}
        effects={[
          new LightingEffect({directionalLight: new DirectionalLight({
            color: [128, 128, 0],
            intensity: 2.0,
            direction: [0, -100, -100],
            _shadow: true
          })})
        ]}
      >
        <StaticMap
            // width="100%"
            // height="100%"
            // {...INITIAL_VIEW_STATE}
            mapStyle="http://local.cleverbuild.biz:8085/styles/positron/style.json"
            mapboxApiAccessToken={MAPBOX_TOKEN}
            ref={ref => {
              // save a reference to the mapboxgl.Map instance
              this._map = ref && ref.getMap();
            }}
            onLoad={this._onMapLoad}
            // gl={gl}
          />
      </DeckGL>
      );
  }
}

export function renderToDOM(container) {
  render(<App />, container);
}
