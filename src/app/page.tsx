import { PixelPool } from '@/app/components/pixel-pool';

const Page = async () => {
  const items = ['Web Developer', 'Lifelong Learner', 'CS Enthusiast'];

  return (
    <div className="mx-auto flex w-full max-w-[94rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 md:py-8">
      <PixelPool />
      <p className="text-fore/65 ml-auto text-right text-sm">{items.join(' · ')}</p>
    </div>
  );
};

export default Page;
