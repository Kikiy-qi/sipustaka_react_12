import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function formatDate(dateString) {
  if (!dateString) return "Baru saja";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBook() {
      try {
        const data = await apiRequest(`/books/${id}`);
        setBook(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [id]);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Hapus buku ini beserta sampulnya? Tindakan ini tidak dapat dibatalkan.",
    );
    if (!confirmed) return;

    setError("");
    setDeleting(true);

    try {
      await apiRequest(`/books/${id}`, { method: "DELETE" });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Memuat detail buku...
        </p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-center">
        <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400">
          {error || "Buku tidak ditemukan"}
        </div>
        <Link
          to="/"
          className="inline-flex items-center text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          ← Kembali ke daftar buku
        </Link>
      </div>
    );
  }

  const coverSrc = book.cover_url
    ? `${book.cover_url}${book.updated_at ? `?v=${encodeURIComponent(book.updated_at)}` : ""}`
    : "";

  return (
    <main className="pt-4 pb-16 lg:pt-8 lg:pb-24 bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800 antialiased">
      <div className="flex justify-between px-4 mx-auto max-w-screen-xl">
        <article className="mx-auto w-full max-w-3xl">
          <div className="mb-6">
            <Link
              to="/"
              className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
            >
              ← Kembali ke Semua Buku
            </Link>
          </div>

          <header className="mb-6 lg:mb-8">
            <address className="flex items-center mb-6 not-italic">
              <div>
                <span className="text-xl font-bold text-gray-900 dark:text-white block">
                  {book.penulis}
                </span>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {book.penerbit} · Tahun {book.tahun_terbit}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  <time dateTime={book.created_at}>
                    {formatDate(book.created_at)}
                  </time>
                </p>
              </div>
            </address>

            <h1 className="mb-4 text-3xl font-extrabold leading-tight text-gray-900 lg:mb-6 lg:text-4xl dark:text-white">
              {book.judul}
            </h1>

            {error && (
              <div className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200">
                {error}
              </div>
            )}

            {token && (
              <div className="flex flex-wrap items-center gap-3 pt-3 pb-5 border-b border-gray-100 dark:border-gray-800">
                <Link
                  to={`/books/${id}/edit`}
                  className="inline-flex items-center text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
                >
                  Edit Buku
                </Link>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {deleting ? "Menghapus..." : "Delete Buku"}
                </button>
                <Link
                  to={`/loans?book_id=${book.id}`}
                  className="inline-flex items-center text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors"
                >
                  Pinjam Buku
                </Link>
              </div>
            )}
          </header>

          <div className="text-gray-800 dark:text-gray-200 text-lg leading-relaxed mb-10 space-y-1">
            <p>Penulis: {book.penulis}</p>
            <p>Penerbit: {book.penerbit}</p>
            <p>Tahun Terbit: {book.tahun_terbit}</p>
            <p>Stok Tersedia: {book.stok}</p>
          </div>

          {coverSrc && (
            <section className="p-5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
                Sampul Buku
              </h2>
              <img
                src={coverSrc}
                alt={book.cover_name || book.judul}
                className="mb-4 max-h-96 rounded-lg border border-gray-200 dark:border-gray-700"
              />
              <a
                href={coverSrc}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center font-medium text-primary-600 dark:text-primary-400 hover:underline text-sm"
              >
                Buka / unduh {book.cover_name || "sampul"}
              </a>
            </section>
          )}
        </article>
      </div>
    </main>
  );
}
