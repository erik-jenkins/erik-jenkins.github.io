export function getAllPosts() {
    const posts = Object.values(
        import.meta.glob("../pages/posts/**/*.md", { eager: true }),
    )
        .filter((post: any) => post.frontmatter.publishedOn != null)
        .sort((a: any, b: any) =>
            b.frontmatter.publishedOn.localeCompare(a.frontmatter.publishedOn),
        );

    return posts;
}

export function getPostsWithTag(posts: any, tag: string) {
    return posts.filter((post: any) => post.frontmatter.tags?.includes(tag));
}
