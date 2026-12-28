/** Complète app.json au moment de la compilation. */
module.exports = ({ config }) => {
  const numero = Number(process.env.BUILD_NUMBER) || 1; // fourni par Codemagic
  const essai = process.env.VARIANTE === 'essai';
  // À fixer définitivement avant la première publication : une boutique ne permet plus de le changer.
  const identifiant = 'tn.budgetobjectifs.app' + (essai ? '.essai' : '');
  return {
    ...config,
    name: essai ? 'Budget essai' : config.name,
    ios: { ...config.ios, bundleIdentifier: identifiant, buildNumber: String(numero) },
    android: { ...config.android, package: identifiant, versionCode: numero },
    plugins: [...config.plugins, './plugins/signature-android'],
  };
};
