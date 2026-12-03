import { DuckHero } from '@/app/components/duck-hero';
import { FadeInUp } from '@/components/fade-in-up';

const Page = async () => {
  const items = ['Web Developer', 'Lifelong Learner', 'CS Enthusiast'];

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-4xl flex-col items-center justify-center gap-6 py-12">
      <DuckHero />

      <FadeInUp delay={0.2}>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm md:text-base">
          {items.map((item, index) => (
            <span key={item} className="flex items-center gap-2">
              <span className="text-fore/70 hover:text-fore transition-colors duration-200">
                {item}
              </span>
              {index < items.length - 1 && <span className="text-fore/30 text-xs">•</span>}
            </span>
          ))}
        </div>
      </FadeInUp>
    </div>
  );
};

export default Page;
