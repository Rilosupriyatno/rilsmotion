import {Config} from '@remotion/cli/config';
import path from 'path';
import webpack from 'webpack';
// GPU rendering. macOS: ANGLE on Metal. Windows: vulkan uses the GPU when the render runs in a desktop session (over ssh Chrome falls
// back to the CPU: start it from a scheduled task instead).
if (process.platform === 'darwin') Config.setChromiumOpenGlRenderer('angle');
if (process.platform === 'win32') Config.setChromiumOpenGlRenderer('vulkan');
// @story = src/videos/<VIDEO>, @cast = src/cast, @style = src/style.
// LIGHT: REMOTION_LOOK=lite (default) | full. "full" swaps engine/chars for engine/chars_full (face light + brush line weight).
Config.overrideWebpackConfig((c) => {
  const v = process.env.VIDEO || 'demo_short';
  const full = process.env.REMOTION_LOOK === 'full';
  const plugins = full ? [...(c.plugins ?? []), new webpack.NormalModuleReplacementPlugin(/(^|\/)chars\/(rig|charparts|faceLight)$/, (r: any) => { r.request = r.request.replace(/chars\/(rig|charparts|faceLight)$/, 'chars_full/$1'); })] : c.plugins;
  return {...c, plugins, resolve: {...c.resolve, alias: {...(c.resolve?.alias ?? {}), '@story': path.resolve(process.cwd(), 'src/videos', v), '@cast': path.resolve(process.cwd(), 'src/cast'), '@style': path.resolve(process.cwd(), 'src/style')}}};
});
