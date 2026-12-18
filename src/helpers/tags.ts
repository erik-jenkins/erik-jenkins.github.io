export function getUniqueTagsForPosts(posts: any[]): string[] {
    const tags = posts.map((post: any) => post.frontmatter.tags).flat();
    return [...new Set(tags)].sort((a: string, b: string) =>
        a.localeCompare(b),
    );
}
