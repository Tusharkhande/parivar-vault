const util = require('util');
if (!util.styleText) {
  util.styleText = (format, text) => text;
}
require('@react-native-community/cli/build/bin.js');
