const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Aperçu web uniquement : expo-sqlite y utilise un fichier wasm et SharedArrayBuffer.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (suite) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  suite(req, res, next);
};
module.exports = config;
