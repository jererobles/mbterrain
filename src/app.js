/* eslint-disable max-statements */
import React, {PureComponent} from 'react';
import {render} from 'react-dom';
import DeckGL from '@deck.gl/react';
import {WebMercatorViewport, COORDINATE_SYSTEM, AmbientLight, LightingEffect, _SunLight as SunLight} from '@deck.gl/core';
import {load} from '@loaders.gl/core';
import {TileLayer} from '@deck.gl/geo-layers';
import {VectorTile} from '@mapbox/vector-tile';
import Protobuf from 'pbf';
import {GeoJsonLayer} from '@deck.gl/layers';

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

const getTerrainData = async ({x, y, z}) => {
  const terrainTile = `${TERRAIN_RGB}/${z}/${x}/${y}.pngraw?access_token=${MAPBOX_TOKEN}`;
  // Some tiles over the ocean may not exist
  // eslint-disable-next-line handle-callback-err
  return await load(terrainTile);
};

const getSurfaceImage = ({x, y, z}) => {
  return `${SATELLITE}/${z}/${x}/${y}@2x.png?access_token=${MAPBOX_TOKEN}`;
  return `https://stamen-tiles.a.ssl.fastly.net/watercolor/${z}/${x}/${y}.jpg`;
};

const TYPE_GRADE = 'Ground Elevation';
const PROP_HEIGHT = 'Height';
const PROP_ELEVATION = 'Elevation';

const terrainLayer = new TileLayer({
  id: 'loader',
  // minZoom: 0,
  // maxZoom: 23,
  // maxCacheSize: 1000,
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
      surfaceImage: getSurfaceImage(props.tile),
      terrainImage: props.data,
      getElevation: (r, g, b) => (r * 65536 + g * 256 + b) / 10 - 10000
    });
  }
});

const buildingsLayer = new TileLayer({
  stroked: false,
  minZoom: 0,
  maxZoom: 15,
  getTileData: async ({x, y, z}) => {
    const mapSource = `http://local.cleverbuild.biz:8085/data/buildings/${z}/${x}/${y}.pbf`;
    const response = await fetch(mapSource);
    const buffer = await response.arrayBuffer();
    const tile = new VectorTile(new Protobuf(buffer));
    const features = [];
    const addZToPolygon = (polygon, elevation) =>
      polygon.map(ring => 
        ring.map(point => 
          point.concat(elevation)
        )
      );
    for (const layerName in tile.layers) {
      const vectorTileLayer = tile.layers[layerName];
      for (let i = 0; i < vectorTileLayer.length; i++) {
        const vectorTileFeature = vectorTileLayer.feature(i);
        const feature = vectorTileFeature.toGeoJSON(x, y, z);
        const e = feature.properties.Elevation;
        if (feature.geometry.type === 'MultiPolygon') {
          feature.geometry.coordinates.map(polygon => addZToPolygon(polygon, e));
        } else {
          feature.geometry.coordinates = addZToPolygon(feature.geometry.coordinates, e);
        }

        feature.geometry.coordinates = feature.geometry.coordinates
        features.push(feature);
      }
    }
    return features;
  },
  renderSubLayers: props => {
    return new GeoJsonLayer({
      id: Math.random() + 'geojson-layer',
      data: props.data,
      pickable: true,
      stroked: true,
      filled: true,
      extruded: true,
      material: true,
      getFillColor: [255, 255, 255],
      getElevation: f => f.properties.Height - f.properties.Elevation,
    });
  }
});

export default class App extends PureComponent {  
  render() {
    return (
      <DeckGL
        initialViewState={INITIAL_VIEW_STATE}
        controller={true}
        layers={[
          terrainLayer,
          buildingsLayer,
        ]}
        effects={[
          new LightingEffect({
            ambientLight: new AmbientLight({
              color: [100, 100, 100],
              intensity: 1
            }),
            directionalLight: new SunLight({
              timestamp: 1577890861000, 
              color: [255, 255, 255],
              intensity: 1,
              _shadow: true
            })
          })
        ]}
      >
        <StaticMap
            mapStyle="http://local.cleverbuild.biz:8085/styles/positron/style.json"
          />
      </DeckGL>
      );
  }
}

export function renderToDOM(container) {
  render(<App />, container);
}
