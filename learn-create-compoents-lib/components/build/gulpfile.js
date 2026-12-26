// gulpfile.js
import gulp from "gulp";
import { removeDist, buildRootStyle, buildStyle, buildComponent } from "./index.js";

const { series } = gulp;

/** @type {ReturnType<typeof series>} */
const build = series(removeDist, buildComponent, buildStyle, buildRootStyle);
export default build;
