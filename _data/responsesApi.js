import { responsesApi } from "../lib/responses.js";
import loadedPlugins from "./loadedPlugins.js";

export default () => responsesApi(loadedPlugins());
