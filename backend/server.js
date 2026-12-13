require("dotenv").config({ override: true });

const app = require("./src/app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`BIRONA Backend berjalan di port ${PORT}`);
});
