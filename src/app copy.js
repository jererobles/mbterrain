/* eslint-disable max-statements */
import React, {useState} from 'react';
import {render} from 'react-dom';
import DeckGL from '@deck.gl/react';
import {WebMercatorViewport, COORDINATE_SYSTEM, AmbientLight, LightingEffect, _SunLight as SunLight} from '@deck.gl/core';
import {load} from '@loaders.gl/core';
import {TileLayer} from '@deck.gl/geo-layers';
import {VectorTile} from '@mapbox/vector-tile';
import Protobuf from 'pbf';
import {GeoJsonLayer} from '@deck.gl/layers';
import {Fp64Extension} from '@deck.gl/extensions';

import { MapboxLayer } from '@deck.gl/mapbox';
import ReactMapGl, { StaticMap } from 'react-map-gl';
import TerrainLayer from './terrain-layer/terrain-layer';
import {getSurface} from './surface';
import {getViewState} from './locations';

// Set your mapbox token here
const MAPBOX_TOKEN = 'pk.eyJ1IjoiamVyZWNsZXZlciIsImEiOiJjazR3czJxeHIwZDJpM3FwZ3J3MmRuYmppIn0.9JAPsb3U61MZ2EBbpGS2Ng';

const INITIAL_VIEW_STATE = {
  latitude: 42.332859,
  longitude: -71.045819,
  zoom: 16.5,
  bearing: 140,
  pitch: 60
};

// Constants
const TERRAIN_RGB = 'https://api.mapbox.com/v4/mapbox.terrain-rgb';

const getTerrainData = async ({x, y, z}) => {
  const terrainTile = `${TERRAIN_RGB}/${z}/${x}/${y}.pngraw?access_token=${MAPBOX_TOKEN}`;
  return await load(terrainTile);
};

const SurfaceDropdown = ({surface, setSurface}) => {
  return (
    <select value={surface} onChange={e => setSurface(e.currentTarget.value)}>
      <option value="none">None</option>
      <option value="sectional">FAA Sectional</option>
      <option value="satellite">Satellite</option>
      <option value="street">OSM Street</option>
    </select>
  );
};

<<<<<<< Updated upstream
const LocationDropdown = ({location, setLocation}) => {
  return (
    <select value={location} onChange={e => setLocation(e.currentTarget.value)}>
      <option value="helens">St Helens</option>
      <option value="dallas">Dallas</option>
      <option value="la">Los Angeles</option>
      <option value="melbourne">Melbourne</option>
      <option value="nyc">New York City</option>
      <option value="sf">San Francisco</option>
    </select>
  );
};

const WireframeCheckbox = ({wireframe, setWireframe}) => {
  return (
    <div>
      <input
        type="checkbox"
        name="wireframe"
        checked={wireframe}
        onChange={e => {
          setWireframe(!wireframe);
        }}
      />
      <label htmlFor="wireframe">Wireframe</label>
    </div>
  );
};

const App = () => {
  const [surface, setSurface] = useState('satellite');
  const [location, setLocation] = useState('helens');
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
  const [wireframe, setWireframe] = useState(false);

  const setLocationProp = l => {
    const vs = getViewState(l);
    setLocation(l);
    setViewState(vs);
  };

  const renderSubLayers = props => {
=======
const terrainLayer = new TileLayer({
  id: 'loader',
  minZoom: 0,
  maxZoom: 14, //23
  maxCacheSize: 99999999999,
  getTileData: getTerrainData,
  renderSubLayers: props => {
>>>>>>> Stashed changes
    const {bbox, z} = props.tile;

    const viewport = new WebMercatorViewport({
      longitude: (bbox.west + bbox.east) / 2,
      latitude: (bbox.north + bbox.south) / 2,
      zoom: z
<<<<<<< Updated upstream
    });
    const bottomLeft = viewport.projectFlat([bbox.west, bbox.south]);
    const topRight = viewport.projectFlat([bbox.east, bbox.north]);

    return new TerrainLayer({
      id: props.id,
      wireframe,
      coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
      bounds: [bottomLeft[0], bottomLeft[1], topRight[0], topRight[1]],
      surfaceImage: getSurface(props.tile, surface),
      terrainImage: props.data,
      // https://docs.mapbox.com/help/troubleshooting/access-elevation-data/#mapbox-terrain-rgb
      // Note - the elevation rendered by this example is greatly exagerated!
      getElevation: (r, g, b) => (r * 65536 + g * 256 + b) / 10 - 10000
      // getElevation: (r, g, b) => -10000 + ((r * 65536 + g * 256 + b) * 0.1)
    });
  };

  const layer = new TileLayer({
    id: 'loader',
    minZoom: 0,
    maxZoom: 23,
    strategy: 'no-overlap',
    getTileData: getTerrainData,
    renderSubLayers
  });

  const setSurfaceProp = val => {
    setSurface(val);
    layer.setState({
      tileset: null
    });
  };

  const setWireframeProp = wf => {
    setWireframe(wf);
    if (wf) {
      setSurfaceProp('none');
    } else {
      setSurfaceProp('satellite');
    }
  };

  return (
    <div>
      <DeckGL initialViewState={viewState} controller={true} layers={[layer]} />
      <div
        style={{
          position: 'absolute'
        }}
      >
        <SurfaceDropdown surface={surface} setSurface={setSurfaceProp} />
        <LocationDropdown location={location} setLocation={setLocationProp} />
        <WireframeCheckbox wireframe={wireframe} setWireframe={setWireframeProp} />
      </div>
    </div>
  );
};
=======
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
      material: {
        ambient: .6,
        diffuse: 0.2,
        shininess: 32,
        specularColor: [30, 30, 30]
      },
      // wireframe: true,
      getFillColor: [230, 230, 230],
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
            sunLight: new SunLight({
              timestamp: 1577890861000, 
              color: [200, 200, 200],
              intensity: 1.7,
              _shadow: true
            }),
            ambientLight: new AmbientLight({
              color: [200, 200, 200],
              intensity: .8
            })
          })
        ]}
      >
        {/* <StaticMap
            mapStyle="http://local.cleverbuild.biz:8085/styles/positron/style.json"
          /> */}
      </DeckGL>
      );
  }
}
>>>>>>> Stashed changes

export function renderToDOM(container) {
  render(<App />, container);
}
