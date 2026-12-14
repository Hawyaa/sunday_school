import React, { useState, useEffect, useCallback } from 'react';
import {
  IconUsers,
  IconPlus,
  IconEdit,
  IconTrash,
  IconCheck,
  IconSearch,
} from './AdminIcons';
import {
  fetchAdminUsers,
  createAdminUser,
  deleteAdminUser,
  type AdminUserRecord,
} from '@/services/admin';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Section Admin' | 'Editor' | 'Auditor';
  section: string;
  status: 'Active' | 'Invited' | 'Suspended';
  lastActive: string;
}

export function AdminUsersView() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<'Super Admin' | 'Section Admin' | 'Editor' | 'Auditor'>('Section Admin');
  const [formSection, setFormSection] = useState('Mezmur');
  const [errorMsg, setErrorMsg] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchAdminUsers();
      const mapped: AdminUser[] = (res.users || []).map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Section Admin',
        section: u.role === 'SUPER_ADMIN' ? 'All Modules' : 'General',
        status: u.isActive ? 'Active' : 'Suspended',
        lastActive: u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never',
      }));
      setUsers(mapped);
    } catch (err: any) {
      console.error('Failed to load admin users:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.section.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingUserId(null);
    setFormName('');
    setFormEmail('');
    setFormRole('Section Admin');
    setFormSection('Mezmur');
    setErrorMsg('');
    setShowModal(true);
  };

  const handleEdit = (u: AdminUser) => {
    setEditingUserId(u.id);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormSection(u.section);
    setErrorMsg('');
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this administrator?')) {
      try {
        await deleteAdminUser(id);
        setUsers((prev) => prev.filter((u) => u.id !== id));
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Failed to remove administrator');
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail) return;
    setErrorMsg('');

    try {
      if (!editingUserId) {
        await createAdminUser({
          name: formName,
          email: formEmail,
          role: formRole === 'Super Admin' ? 'SUPER_ADMIN' : 'ADMIN',
        });
      }
      setShowModal(false);
      loadUsers();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save administrator');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header action bar */}
      <div className="bg-white p-4 rounded-xl border border-[#EAE6DF] shadow-[0_2px_8px_rgba(15,27,62,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7C88A8]">
            <IconSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search admins by name, email, or section..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2.5 rounded-lg border border-[#D5D0C7] focus:outline-none focus:border-[#C8952F] bg-[#FAF9F6]/50"
          />
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#082052] hover:bg-[#1A2D66] text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <IconPlus className="w-3.5 h-3.5" />
          <span>+ Add Administrator</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-[#EAE6DF] shadow-[0_2px_8px_rgba(15,27,62,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#2A354F]">
            <thead className="bg-[#FAF7F2] text-[#6B7897] font-semibold text-[11px] uppercase tracking-wider border-b border-[#EAE6DF]">
              <tr>
                <th className="py-3.5 px-6">USER</th>
                <th className="py-3.5 px-6">ROLE</th>
                <th className="py-3.5 px-6">ASSIGNED SECTION</th>
                <th className="py-3.5 px-6">STATUS</th>
                <th className="py-3.5 px-6">LAST ACTIVE</th>
                <th className="py-3.5 px-6 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE9]">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#111C38] text-[#C8952F] font-bold text-xs flex items-center justify-center flex-shrink-0">
                        {u.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-[#082052]">{u.name}</div>
                        <div className="text-[11px] text-[#7C88A8]">{u.email}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.role === 'Super Admin'
                          ? 'bg-[#FAF4E6] text-[#A27B2C] border border-[#E9D9B2]'
                          : 'bg-[#F1F4F9] text-[#4A5568]'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>

                  <td className="py-4 px-6 font-medium text-[#2A354F]">
                    {u.section}
                  </td>

                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        u.status === 'Active'
                          ? 'bg-[#E6F4EA] text-[#137333]'
                          : 'bg-[#EEF0FA] text-[#3B5998]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.status === 'Active' ? 'bg-[#137333]' : 'bg-[#3B5998]'
                        }`}
                      ></span>
                      {u.status}
                    </span>
                  </td>

                  <td className="py-4 px-6 text-[#7C88A8]">
                    {u.lastActive}
                  </td>

                  <td className="py-4 px-6 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(u)}
                      className="p-1.5 text-[#5A6479] hover:text-[#082052] hover:bg-[#F2EFE9] rounded-md transition-colors"
                      title="Edit"
                    >
                      <IconEdit className="w-3.5 h-3.5" />
                    </button>
                    {u.role !== 'Super Admin' && (
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="p-1.5 text-[#B3261E] hover:bg-[#FCE8E6] rounded-md transition-colors"
                        title="Delete"
                      >
                        <IconTrash className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Admin Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#EAE6DF] animate-in fade-in zoom-in-95 duration-150">
            <h3 className="font-serif text-xl font-bold text-[#082052] mb-1">
              {editingUserId ? 'Edit Administrator' : 'Add New Administrator'}
            </h3>
            <p className="text-xs text-[#6B7897] mb-5">
              Assign role privileges and section access permissions.
            </p>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#082052] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Deacon Ermias"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[#D5D0C7] focus:outline-none focus:border-[#C8952F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#082052] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="admin@abunemedia.org"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[#D5D0C7] focus:outline-none focus:border-[#C8952F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#082052] mb-1">
                  Role
                </label>
                <select
                  value={formRole}
                  onChange={(e) =>
                    setFormRole(e.target.value as 'Super Admin' | 'Section Admin' | 'Editor' | 'Auditor')
                  }
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[#D5D0C7] focus:outline-none focus:border-[#C8952F] bg-white"
                >
                  <option value="Super Admin">Super Admin</option>
                  <option value="Section Admin">Section Admin</option>
                  <option value="Editor">Editor</option>
                  <option value="Auditor">Auditor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#082052] mb-1">
                  Assigned Section
                </label>
                <select
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[#D5D0C7] focus:outline-none focus:border-[#C8952F] bg-white"
                >
                  <option value="All Modules">All Modules (Full Access)</option>
                  <option value="Announcements">Announcements</option>
                  <option value="Events">Events</option>
                  <option value="Reports">Reports</option>
                  <option value="Mezmur">Mezmur</option>
                  <option value="Teachings">Teachings</option>
                  <option value="Gallery">Gallery</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#F2EFE9]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#D5D0C7] text-xs font-semibold text-[#5A6479] hover:bg-[#FAF7F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#082052] hover:bg-[#1A2D66] text-white text-xs font-semibold transition-colors"
                >
                  Save Administrator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
