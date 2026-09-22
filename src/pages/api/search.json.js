export const prerender = false;
import { getCollection } from 'astro:content';

export const GET = async ({ request }) => {
    try {
        const url = new URL(request.url);
        const query = url.searchParams.get('q')?.toLowerCase().trim() || '';

        const posts = await getCollection('blog');

        // Filtrer les articles selon la recherche sur le titre ou la description
        const filteredPosts = posts.filter(post => {
            const title = post.data.title?.toLowerCase() || '';
            const description = post.data.description?.toLowerCase() || '';
            return title.includes(query) || description.includes(query);
        }).map(post => ({
            id: post.id,
            title: post.data.title,
            description: post.data.description,
            heroImage: post.data.heroImage,
            date: post.data.date,
            categories: post.data.categories || []
        }));

        return new Response(JSON.stringify({ success: true, posts: filteredPosts }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        return new Response(JSON.stringify({ success: false, message: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}