import {LightingEffect as CoreLightingEffect} from '@deck.gl/core';

export default class LightingEffect extends CoreLightingEffect {
  constructor(props) {
    super(props);
    this.shadowColor =  [0, 0, 0, 90 / 255];
  }
}
