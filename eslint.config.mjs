import repositoryConfig from "./packages/config/eslint/repository.mjs";
import strictConfig from "./packages/config/eslint/strict.mjs";

export default [...strictConfig, ...repositoryConfig];
