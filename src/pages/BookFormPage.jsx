import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";

const ACCEPTED_COVERS = ".jpg,.jpeg,.png";
const MAX_COVER_SIZE = 2 * 1024 * 1024;

function isImagePreviewable(selected) {
  if (!selected) return false;
  if (selected.type && selected.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|gif|webp)$/i.test(selected.name || "");
}

export default function BookFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    judul: "",
    penulis: "",
    penerbit: "",
    tahun_terbit: "",
    stok: "",
  });
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [currentCoverUrl, setCurrentCoverUrl] = useState("");
  const [currentCoverName, setCurrentCoverName] = useState("");
  const [removeCover, setRemoveCover] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;

    async function loadBook() {
      try {
        const data = await apiRequest(`/books/${id}`);
        setForm({
          judul: data.judul ?? "",
          penulis: data.penulis ?? "",
          penerbit: data.penerbit ?? "",
          tahun_terbit:
            data.tahun_terbit !== null && data.tahun_terbit !== undefined
              ? String(data.tahun_terbit)
              : "",
          stok:
            data.stok !== null && data.stok !== undefined
              ? String(data.stok)
              : "",
        });
        setCurrentCoverName(data.cover_name || "");
        setCurrentCoverUrl(
          data.cover_url
            ? `${data.cover_url}${data.updated_at ? `?v=${encodeURIComponent(data.updated_at)}` : ""}`
            : "",
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [id, isEdit]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function handleFileChange(event) {
    const selected = event.target.files[0] || null;
    if (selected && selected.size > MAX_COVER_SIZE) {
      setError("Ukuran sampul buku maksimal 2 MB.");
      event.target.value = "";
      setFile(null);
      setPreviewUrl("");
      return;
    }

    setError("");
    setFile(selected);
    setPreviewUrl(
      selected && isImagePreviewable(selected)
        ? URL.createObjectURL(selected)
        : "",
    );
    if (selected) setRemoveCover(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("judul", form.judul);
    formData.append("penulis", form.penulis);
    formData.append("penerbit", form.penerbit);
    formData.append("tahun_terbit", form.tahun_terbit);
    formData.append("stok", form.stok);

    if (file) formData.append("cover", file);

    if (isEdit) {
      formData.append("_method", "PATCH");
      if (!file && removeCover) formData.append("remove_cover", "1");
    }

    try {
      const data = await apiRequest(isEdit ? `/books/${id}` : "/books", {
        method: "POST",
        body: formData,
      });

      navigate(`/books/${data.id ?? id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 dark:text-gray-400">Memuat form...</p>
      </div>
    );
  }

  const displayedPreview = previewUrl || (!removeCover ? currentCoverUrl : "");

  return (
    <section className="max-w-2xl mx-auto my-6 p-6 sm:p-8 bg-white border border-gray-200 rounded-xl shadow-xs dark:bg-gray-800 dark:border-gray-700">
      <div className="mb-6">
        <Link
          to={isEdit ? `/books/${id}` : "/"}
          className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          ← Batal & Kembali
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          {isEdit ? "Edit Buku" : "Tambah Buku Baru"}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {isEdit
            ? "Perbarui data buku dan sampul koleksi SiPustaka."
            : "Tambahkan buku baru ke koleksi SiPustaka."}
        </p>
      </div>

      {error && (
        <div className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200">
          <span className="font-medium">Error:</span> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="judul"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Judul Buku
          </label>
          <input
            id="judul"
            name="judul"
            value={form.judul}
            onChange={handleChange}
            maxLength={255}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            placeholder="Misal: Pemrograman Web Modern"
            required
          />
        </div>

        <div>
          <label
            htmlFor="penulis"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Penulis
          </label>
          <input
            id="penulis"
            name="penulis"
            value={form.penulis}
            onChange={handleChange}
            maxLength={255}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            placeholder="Misal: Budi Santoso"
            required
          />
        </div>

        <div>
          <label
            htmlFor="penerbit"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Penerbit
          </label>
          <input
            id="penerbit"
            name="penerbit"
            value={form.penerbit}
            onChange={handleChange}
            maxLength={255}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            placeholder="Misal: Informatika Press"
            required
          />
        </div>

        <div>
          <label
            htmlFor="tahun_terbit"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Tahun Terbit
          </label>
          <input
            id="tahun_terbit"
            name="tahun_terbit"
            type="number"
            value={form.tahun_terbit}
            onChange={handleChange}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            placeholder="2025"
            required
          />
        </div>

        <div>
          <label
            htmlFor="stok"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Stok
          </label>
          <input
            id="stok"
            name="stok"
            type="number"
            value={form.stok}
            onChange={handleChange}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            placeholder="5"
            required
          />
        </div>

        <div>
          <label
            htmlFor="cover"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Sampul Buku (opsional, maks. 2 MB)
          </label>
          <input
            id="cover"
            name="cover"
            type="file"
            accept={ACCEPTED_COVERS}
            onChange={handleFileChange}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Format jpg, jpeg, atau png.
          </p>

          {displayedPreview && (
            <img
              src={displayedPreview}
              alt="Pratinjau sampul"
              className="mt-3 max-h-64 rounded-lg border border-gray-200 dark:border-gray-700"
            />
          )}

          {isEdit && currentCoverName && !file && (
            <label className="mt-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={removeCover}
                onChange={(e) => setRemoveCover(e.target.checked)}
              />
              Hapus sampul saat ini ({currentCoverName})
            </label>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-3 text-center dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan"
                : "Simpan Buku"}
          </button>
        </div>
      </form>
    </section>
  );
}
