"use client";

import React, { useEffect, useState } from "react";
import { Loader2, RefreshCw, AlertTriangle, Search } from "lucide-react";
import { getUsers, formatDateTime, type AdminUser } from "@/lib/api/admin-ops";

const ROLE_BADGE_CLASSES: Record<AdminUser["role"], string> = {
  admin: "bg-brandGold/15 text-brandGold border border-brandGold/30",
  photographer: "bg-gray-100 text-gray-700 border border-gray-200",
};

export default function AdminCustomersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadUsers() {
      try {
        const data = await getUsers();
        setUsers(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load clients. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    void loadUsers();
  }, [reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const normalized = query.trim().toLowerCase();
  const filteredUsers = normalized
    ? users.filter(
        (u) =>
          (u.name ?? "").toLowerCase().includes(normalized) ||
          (u.email ?? "").toLowerCase().includes(normalized) ||
          (u.phone ?? "").toLowerCase().includes(normalized)
      )
    : users;

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2">Client Management</h1>
          <p className="font-sans text-brandMuted text-sm">Manage client accounts and permissions.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-8 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <p className="font-sans text-sm">{error}</p>
        </div>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-brandBorder">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-brandMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email or phone..."
              className="w-full bg-brandBg border border-brandBorder rounded-lg pl-10 pr-4 py-2 font-sans text-sm outline-none focus:border-brandGold"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Name</th>
                <th className="p-4 font-medium">Email</th>
                <th className="p-4 font-medium">Phone</th>
                <th className="p-4 font-medium">Role</th>
                <th className="p-4 pr-6 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-brandGold mx-auto" />
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-brandMuted font-sans text-sm">
                    {normalized ? "No clients match your search." : "No clients found yet."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-brandBorder hover:bg-brandBg/30 transition-colors">
                    <td className="p-4 pl-6 font-sans text-sm font-medium text-brandDark">
                      {user.name || "—"}
                    </td>
                    <td className="p-4 font-sans text-sm text-brandDark">{user.email}</td>
                    <td className="p-4 font-sans text-sm text-brandMuted">{user.phone || "—"}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans ${
                          ROLE_BADGE_CLASSES[user.role] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="p-4 pr-6 font-sans text-sm text-brandMuted">
                      {formatDateTime(user.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-brandBorder text-center">
          <p className="font-sans text-xs text-brandMuted">
            {filteredUsers.length} {filteredUsers.length === 1 ? "client" : "clients"}
          </p>
        </div>
      </div>
    </div>
  );
}
