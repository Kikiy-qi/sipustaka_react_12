import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function getTodayDate() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function getDateAfterDays(days) {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LoansPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialBookId = searchParams.get("book_id") || "";

  const [loans, setLoans] = useState([]);
  const [books, setBooks] = useState([]);
  const [activeTab, setActiveTab] = useState("mine");
  const [form, setForm] = useState({
    book_id: initialBookId,
    tanggal_pinjam: getTodayDate(),
    tanggal_kembali: getDateAfterDays(7),
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [formError, setFormError] = useState("");
  const [listError, setListError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [loansData, booksData] = await Promise.all([
          apiRequest("/loans"),
          apiRequest("/books"),
        ]);
        setLoans(loansData);
        setBooks(booksData);
        setForm((current) => ({
          ...current,
          book_id:
            current.book_id ||
            (booksData.length > 0 ? String(booksData[0].id) : ""),
        }));
      } catch (err) {
        setListError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleBorrowSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      const created = await apiRequest("/loans", {
        method: "POST",
        body: JSON.stringify({
          book_id: Number(form.book_id),
          tanggal_pinjam: form.tanggal_pinjam,
          tanggal_kembali: form.tanggal_kembali,
        }),
      });
      setLoans((current) => [created, ...current]);
      setSuccessMessage("Peminjaman buku berhasil dicatat.");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturnLoan(loanId) {
    setListError("");
    setSuccessMessage("");
    setActionId(loanId);

    try {
      const updated = await apiRequest(`/loans/${loanId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Dikembalikan" }),
      });
      setLoans((current) =>
        current.map((item) => (item.id === loanId ? updated : item)),
      );
      setSuccessMessage(
        "Status peminjaman berhasil diubah menjadi Dikembalikan.",
      );
    } catch (err) {
      setListError(err.message);
    } finally {
      setActionId(null);
    }
  }

  async function handleDeleteLoan(loanId) {
    const confirmed = window.confirm("Hapus data peminjaman ini?");
    if (!confirmed) return;

    setListError("");
    setSuccessMessage("");
    setActionId(loanId);

    try {
      await apiRequest(`/loans/${loanId}`, { method: "DELETE" });
      setLoans((current) => current.filter((item) => item.id !== loanId));
      setSuccessMessage("Data peminjaman berhasil dihapus.");
    } catch (err) {
      setListError(err.message);
    } finally {
      setActionId(null);
    }
  }

  const myLoans = loans.filter(
    (loan) => user && Number(loan.user_id) === Number(user.id),
  );
  const displayedLoans = activeTab === "mine" ? myLoans : loans;

  return (
    <div className="space-y-8">
      <section className="max-w-2xl mx-auto mb-8 p-6 sm:p-8 bg-white border border-gray-200 rounded-xl shadow-xs dark:bg-gray-800 dark:border-gray-700">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
          >
            ← Kembali ke Semua Buku
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Pinjam Buku
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Catat peminjaman buku baru ke SiPustaka.
          </p>
        </div>

        {successMessage && (
          <div className="p-4 mb-6 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-gray-900 dark:text-emerald-400 border border-emerald-200">
            {successMessage}
          </div>
        )}

        {formError && (
          <div className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200">
            <span className="font-medium">Error:</span> {formError}
          </div>
        )}

        <form onSubmit={handleBorrowSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="book_id"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Pilih Buku
            </label>
            <select
              id="book_id"
              name="book_id"
              value={form.book_id}
              onChange={handleChange}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            >
              {books.length === 0 ? (
                <option value="">Belum ada buku tersedia</option>
              ) : (
                books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.judul} - {book.penulis} (Stok: {book.stok})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="tanggal_pinjam"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Tanggal Pinjam
            </label>
            <input
              id="tanggal_pinjam"
              name="tanggal_pinjam"
              type="date"
              value={form.tanggal_pinjam}
              onChange={handleChange}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="tanggal_kembali"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Tanggal Kembali
            </label>
            <input
              id="tanggal_kembali"
              name="tanggal_kembali"
              type="date"
              value={form.tanggal_kembali}
              onChange={handleChange}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || books.length === 0}
              className="w-full text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-3 text-center dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Menyimpan..." : "Pinjam Buku"}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="py-8 px-4 mx-auto max-w-screen-xl lg:py-12 lg:px-6">
          <div className="mx-auto max-w-screen-sm text-center mb-8">
            <h2 className="mb-3 text-3xl tracking-tight font-extrabold text-gray-900 dark:text-white">
              Daftar Peminjaman
            </h2>
            <p className="font-light text-gray-500 dark:text-gray-400">
              Ubah status menjadi Dikembalikan atau hapus peminjaman milik Anda.
            </p>

            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("mine")}
                className={
                  activeTab === "mine"
                    ? "text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer"
                    : "text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                }
              >
                Peminjaman Saya ({myLoans.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={
                  activeTab === "all"
                    ? "text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer"
                    : "text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                }
              >
                Semua Peminjaman ({loans.length})
              </button>
            </div>
          </div>

          {listError && (
            <div
              className="p-4 mb-8 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
              role="alert"
            >
              <span className="font-medium">Error:</span> {listError}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center">
              <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-gray-500 dark:text-gray-400">
                Memuat peminjaman...
              </p>
            </div>
          ) : displayedLoans.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Belum ada data peminjaman
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Gunakan form di atas untuk meminjam buku.
              </p>
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-2">
              {displayedLoans.map((loan) => {
                const borrowerName =
                  loan.user?.name || `Pengguna #${loan.user_id}`;
                const isReturned = loan.status === "Dikembalikan";
                const isBusy = actionId === loan.id;

                return (
                  <article
                    key={loan.id}
                    className="p-6 bg-white rounded-lg border border-gray-200 shadow-xs hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-5 text-gray-500 dark:text-gray-400">
                        <span
                          className={`text-xs font-medium inline-flex items-center px-2.5 py-0.5 rounded-sm ${
                            isReturned
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                              : "bg-primary-100 text-primary-800 dark:bg-primary-900/60 dark:text-primary-300"
                          }`}
                        >
                          {loan.status}
                        </span>
                        <span className="text-sm">
                          {formatDate(loan.tanggal_pinjam)}
                        </span>
                      </div>

                      <h3 className="mb-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                        {loan.book ? (
                          <Link to={`/books/${loan.book_id}`}>
                            {loan.book.judul}
                          </Link>
                        ) : (
                          `Buku #${loan.book_id}`
                        )}
                      </h3>

                      <p className="mb-5 font-light text-gray-500 dark:text-gray-400">
                        Peminjam: {borrowerName} · Kembali:{" "}
                        {formatDate(loan.tanggal_kembali)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                      {!isReturned && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReturnLoan(loan.id)}
                          className="inline-flex items-center text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? "Memproses..." : "Tandai Dikembalikan"}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteLoan(loan.id)}
                        className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
