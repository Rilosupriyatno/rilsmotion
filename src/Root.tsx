// Registers the video chosen by the VIDEO env var Story = src/videos/<VIDEO>/.
import {Composition} from 'remotion';
import {Video, TOTAL} from './engine/render/Video';
import {FRAME} from './engine/camera/camera';
export const Root = () => (<>
  <Composition id="Video" component={Video} durationInFrames={TOTAL} fps={30} width={FRAME.w} height={FRAME.h} />
  <Composition id="Preview" component={Video} durationInFrames={TOTAL} fps={30} width={FRAME.w / 2} height={FRAME.h / 2} />
</>);
