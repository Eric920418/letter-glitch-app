import LetterGlitch from '@/components/LetterGlitch';

export default function Home() {
  return (
    <main className="w-screen h-screen">
      <LetterGlitch
        glitchColors={['#FFFFFF', '#E0E0E0', '#C0C0C0']}
        glitchSpeed={50}
        centerVignette={false}
        outerVignette={true}
        smooth={true}
        scrollSpeed={90}
        heroImage="/hero.svg"
        heroOffsetX={400}
        heroOffsetY={0}
        heroScale={0.45}
        phase1Duration={2000}
        phase2Duration={2000}
        phase3Duration={2500}
        phase4Duration={1500}
      />
    </main>
  );
}
