import { useCallback, useEffect, useState } from "react";
import { Heart, MessageCircle, Send, Trash2, LoaderCircle } from "lucide-react";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const Posts = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [comments, setComments] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const userId = String(user?._id || user?.id || "");

  const loadPosts = useCallback(async () => {
    try {
      setError("");
      const response = await api.get("/posts");
      setPosts(response.data.posts || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load posts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const publishPost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      setBusy(true);
      await api.post("/posts", { content });
      setContent("");
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish post");
    } finally {
      setBusy(false);
    }
  };

  const likePost = async (id) => {
    try {
      await api.post(`/posts/${id}/like`);
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to like post");
    }
  };

  const addComment = async (id) => {
    const text = comments[id]?.trim();
    if (!text) return;

    try {
      await api.post(`/posts/${id}/comments`, { text });
      setComments((old) => ({ ...old, [id]: "" }));
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to comment");
    }
  };

  const removePost = async (id) => {
    if (!window.confirm("Delete this post?")) return;

    try {
      await api.delete(`/posts/${id}`);
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete post");
    }
  };

  const removeComment = async (postId, commentId) => {
    try {
      await api.delete(`/posts/${postId}/comments/${commentId}`);
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete comment");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Campus Feed</h1>
          <p className="mt-2 text-slate-500">Share updates and connect with your campus community</p>
        </header>

        {error && <p className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <form onSubmit={publishPost} className="mb-7 rounded-2xl border bg-white p-5 shadow-sm">
          <p className="mb-3 font-semibold text-slate-800">Share something with campus</p>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={3000}
            rows={4}
            placeholder={`What's happening, ${user?.name || "student"}?`}
            className="w-full resize-none rounded-xl border border-slate-200 p-4 outline-none focus:border-indigo-500"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">{content.length}/3000</span>
            <button type="submit" disabled={busy || !content.trim()} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">
              <Send size={16} />
              {busy ? "Publishing..." : "Publish"}
            </button>
          </div>
        </form>

        {loading ? (
          <div className="flex justify-center py-12">
            <LoaderCircle className="animate-spin text-indigo-600" size={32} />
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border bg-white p-12 text-center text-slate-500">
            No posts yet. Be the first to share something!
          </div>
        ) : (
          <div className="space-y-5">
            {posts.map((post) => {
              const isAuthor = String(post.author?._id) === userId;
              const liked = post.likes?.some((id) => String(id) === userId);

              return (
                <article key={post._id} className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{post.author?.name || "Campus Student"}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {new Date(post.createdAt).toLocaleString()}
                        {post.community?.name && ` · ${post.community.name}`}
                      </p>
                    </div>
                    {(isAuthor || user?.role === "admin") && (
                      <button onClick={() => removePost(post._id)} className="text-slate-400 hover:text-red-600">
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <p className="my-5 whitespace-pre-wrap text-slate-700">{post.content}</p>

                  <div className="flex items-center gap-5 border-y border-slate-100 py-3">
                    <button onClick={() => likePost(post._id)} className={`flex items-center gap-2 text-sm ${liked ? "text-rose-600" : "text-slate-500"}`}>
                      <Heart size={18} fill={liked ? "currentColor" : "none"} />
                      {post.likes?.length || 0} Likes
                    </button>
                    <span className="flex items-center gap-2 text-sm text-slate-500">
                      <MessageCircle size={18} />
                      {post.comments?.length || 0} Comments
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {post.comments?.map((comment) => {
                      const canDelete =
                        String(comment.user?._id) === userId ||
                        isAuthor ||
                        user?.role === "admin";

                      return (
                        <div key={comment._id} className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3">
                          <div>
                            <p className="text-sm font-semibold">{comment.user?.name || "Student"}</p>
                            <p className="mt-1 text-sm text-slate-600">{comment.text}</p>
                          </div>
                          {canDelete && (
                            <button onClick={() => removeComment(post._id, comment._id)} className="text-slate-400 hover:text-red-600">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <input
                      value={comments[post._id] || ""}
                      onChange={(e) => setComments((old) => ({ ...old, [post._id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addComment(post._id);
                        }
                      }}
                      placeholder="Write a comment..."
                      maxLength={500}
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                    <button onClick={() => addComment(post._id)} className="rounded-xl bg-indigo-600 px-4 text-white">
                      <Send size={17} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default Posts;
