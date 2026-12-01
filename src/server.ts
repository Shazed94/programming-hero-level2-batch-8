import app from "./app";
import initDB from "./config/db";
import config from "./config/env";

const main = async () => {
  initDB();
  app.listen(config.port, () => {
    console.log(`App listening on port ${config.port}`);
  });
};

main();
