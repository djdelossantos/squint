const appJson = require("./app.json");

module.exports = () => {
  const expoConfig = appJson.expo;

  return {
    ...expoConfig,
    extra: {
      mapboxAccessToken: process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ?? null
    }
  };
};
