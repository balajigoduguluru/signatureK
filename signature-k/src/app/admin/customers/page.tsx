"use client";

import React, { useEffect, useState, useRef } from "react";
import { Loader2, RefreshCw, AlertTriangle, Search } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { getUsers, formatDateTime, type AdminUser } from "@/lib/api/admin-ops";

const ROLE_BADGE_CLASSES: Record<AdminUser["role"], string> = {
  superadmin: "bg-brandDark text-brandGold border border-brandGold/40",
  admin: "bg-brandGold/15 text-brandGold border border-brandGold/30",
  client: "bg-gray-100 text-gray-700 border border-gray-200",
};

export default function AdminCustomersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const tableContainerRef = useRef<HTMLDivElement>(null);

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

  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: filteredUsers.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 64,
    overscan: 15,
  });

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2">Client Management</h1>
          <p className="font-sans text-brandMuted text-sm">Manage client accounts and permissions with high-performance virtualized tables.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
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

        {loading ? (
          <div className="p-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold mx-auto" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-16 text-center text-brandMuted font-sans text-sm">
            {normalized ? "No clients match your search." : "No clients found yet."}
          </div>
        ) : (
          <div
            ref={tableContainerRef}
            className="max-h-[600px] overflow-y-auto relative w-full"
          >
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-brandBg/95 backdrop-blur-sm border-b border-brandBorder shadow-sm">
                <tr className="text-brandMuted font-sans text-xs uppercase tracking-wider">
                  <th className="p-4 pl-6 font-medium">Name</th>
                  <th className="p-4 font-medium">Email</th>
                  <th className="p-4 font-medium">Phone</th>
                  <th className="p-4 font-medium">Role</th>
                  <th className="p-4 pr-6 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody
                style={{
                  height: `${rowVirtualizer.getTotalSize()}px`,
                  position: "relative",
                }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const user = filteredUsers[virtualRow.index];
                  return (
                    <tr
                      key={user.id}
                      ref={rowVirtualizer.measureElement}
                      data-index={virtualRow.index}
                      className="absolute top-0 left-0 w-full border-b border-brandBorder hover:bg-brandBg/40 transition-colors flex items-center"
                      style={{
                        transform: `translateY(${virtualRow.start}px)`,
                        height: `${virtualRow.size}px`,
                      }}
                    >
                      <td className="p-4 pl-6 font-sans text-sm font-medium text-brandDark w-1/4 truncate">
                        {user.name || "—"}
                      </td>
                      <td className="p-4 font-sans text-sm text-brandDark w-1/4 truncate">{user.email}</td>
                      <td className="p-4 font-sans text-sm text-brandMuted w-1/5 truncate">{user.phone || "—"}</td>
                      <td className="p-4 w-[15%]">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans ${
                            ROLE_BADGE_CLASSES[user.role] ?? "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4 pr-6 font-sans text-sm text-brandMuted w-[15%] truncate">
                        {formatDateTime(user.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 border-t border-brandBorder text-center">
          <p className="font-sans text-xs text-brandMuted">
            Showing {filteredUsers.length} client{filteredUsers.length === 1 ? "" : "s"} (Virtualized for high performance)
          </p>
        </div>
      </div>
    </div>
  );
}
