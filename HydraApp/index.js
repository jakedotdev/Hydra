/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './App';

console.log('Registering app component...');
AppRegistry.registerComponent('Hydra', () => {
  console.log('App component is being rendered');
  return App;
});
console.log('App component registered');
