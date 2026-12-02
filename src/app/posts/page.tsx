import { getAllPosts } from '@/lib/posts';
import { FadeInUp } from '@/components/fade-in-up';
import { PostCard } from '@/app/posts/components/post-card';
import Link from 'next/link';

const Page = async () => {
  const posts = await getAllPosts();
  return (
    <div className="mx-auto max-w-4xl">
      <div className="p-8">
        <div className="mb-2 text-center text-3xl font-bold tracking-tight">Posts</div>
        <div className="bg-accent-amber mx-auto h-0.5 w-16" />
      </div>
      {/* posts */}
      <FadeInUp>
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/posts/${post.slug}`}
              className="group focus-visible:ring-2 focus-visible:ring-[var(--accent-sky)] focus-visible:outline-none"
            >
              <PostCard post={post} />
            </Link>
          ))}
        </div>
      </FadeInUp>
    </div>
  );
};

export default Page;
