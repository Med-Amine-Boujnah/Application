const { withAppBuildGradle } = require('expo/config-plugins');

/** Signe la version « release » avec la clé fournie par Codemagic. Sans elle, la clé de test reste utilisée. */
module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    const remplacer = (motif, texte) => {
      if (!motif.test(c.modResults.contents)) throw new Error('signature-android : build.gradle a changé, plugin à adapter.');
      c.modResults.contents = c.modResults.contents.replace(motif, texte);
    };
    if (c.modResults.contents.includes('CM_KEYSTORE_PATH')) return c;
    remplacer(
      /signingConfigs \{\n/,
      `signingConfigs {
        if (System.getenv("CM_KEYSTORE_PATH")) {
            release {
                storeFile file(System.getenv("CM_KEYSTORE_PATH"))
                storePassword System.getenv("CM_KEYSTORE_PASSWORD")
                keyAlias System.getenv("CM_KEY_ALIAS")
                keyPassword System.getenv("CM_KEY_PASSWORD")
            }
        }
`
    );
    remplacer(/(release \{\s*(?:\/\/[^\n]*\n\s*)*signingConfig )signingConfigs\.debug/, '$1System.getenv("CM_KEYSTORE_PATH") ? signingConfigs.release : signingConfigs.debug');
    return c;
  });
