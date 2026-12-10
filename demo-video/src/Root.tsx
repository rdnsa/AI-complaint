import { Composition, Folder } from 'remotion';
import { FPS, KATO_FRAMES, KatoDemo } from './KatoDemo';
import { AiTicket } from './scenes/AiTicket';
import { Intro, Outro } from './scenes/Titles';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="KatoDemo" component={KatoDemo} durationInFrames={KATO_FRAMES} fps={FPS} width={1920} height={1080} />
    <Folder name="Scenes">
      <Composition id="Intro" component={Intro} durationInFrames={150} fps={FPS} width={1920} height={1080} />
      <Composition id="AiTicket" component={AiTicket} durationInFrames={330} fps={FPS} width={1920} height={1080} />
      <Composition id="Outro" component={Outro} durationInFrames={260} fps={FPS} width={1920} height={1080} />
    </Folder>
  </>
);
