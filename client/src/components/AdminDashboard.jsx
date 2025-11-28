import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import API_URL from '../config';

const AdminDashboard = () => {
    const { logout, user } = useAuth();
    const [activeTab, setActiveTab] = useState('staff');
    const [staffList, setStaffList] = useState([]);
    const [attendanceLogs, setAttendanceLogs] = useState([]);
    const [filteredLogs, setFilteredLogs] = useState([]);
    const [editingStaff, setEditingStaff] = useState(null);
    const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });
    const [newStaff, setNewStaff] = useState({
        username: '',
        password: '',
        full_name: '',
        assigned_lat: '',
        assigned_lng: '',
        allowed_radius_meters: 50
    });

    useEffect(() => {
        if (activeTab === 'staff') fetchStaff();
        if (activeTab === 'attendance') fetchAttendance();
    }, [activeTab]);

    useEffect(() => {
        filterLogs();
    }, [attendanceLogs, dateFilter]);

    const fetchStaff = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/admin/staff`);
            setStaffList(res.data);
        } catch (error) {
            console.error('Error fetching staff', error);
        }
    };

    const fetchAttendance = async () => {
        try {
            const res = await axios.get(`${API_URL}/api/admin/attendance`);
            setAttendanceLogs(res.data);
        } catch (error) {
            console.error('Error fetching attendance', error);
        }
    };

    const filterLogs = () => {
        let filtered = [...attendanceLogs];

        if (dateFilter.startDate) {
            const startDate = new Date(dateFilter.startDate);
            startDate.setHours(0, 0, 0, 0);
            filtered = filtered.filter(log => new Date(log.check_in_time) >= startDate);
        }

        if (dateFilter.endDate) {
            const endDate = new Date(dateFilter.endDate);
            endDate.setHours(23, 59, 59, 999);
            filtered = filtered.filter(log => new Date(log.check_in_time) <= endDate);
        }

        setFilteredLogs(filtered);
    };

    const clearDateFilter = () => {
        setDateFilter({ startDate: '', endDate: '' });
    };

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API_URL}/api/admin/staff`, newStaff);
            setNewStaff({
                username: '',
                password: '',
                full_name: '',
                assigned_lat: '',
                assigned_lng: '',
                allowed_radius_meters: 50
            });
            fetchStaff();
            alert('Staff created successfully');
        } catch (error) {
            alert('Error creating staff: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleUpdateStaff = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`${API_URL}/api/admin/staff/${editingStaff.id}`, editingStaff);
            setEditingStaff(null);
            fetchStaff();
            alert('Staff updated successfully');
        } catch (error) {
            alert('Error updating staff: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleDeleteStaff = async (id) => {
        if (window.confirm('Are you sure you want to delete this staff member?')) {
            try {
                await axios.delete(`${API_URL}/api/admin/staff/${id}`);
                fetchStaff();
                alert('Staff deleted successfully');
            } catch (error) {
                alert('Error deleting staff: ' + (error.response?.data?.error || error.message));
            }
        }
    };

    const downloadCSV = () => {
        const logsToExport = filteredLogs.length > 0 ? filteredLogs : attendanceLogs;
        const headers = ['Staff Name', 'Check In Time', 'Check In Location', 'Check Out Time', 'Check Out Location', 'Duration (minutes)'];
        const rows = logsToExport.map(log => {
            const checkInTime = new Date(log.check_in_time);
            const checkOutTime = log.check_out_time ? new Date(log.check_out_time) : null;
            const duration = checkOutTime ? Math.round((checkOutTime - checkInTime) / 1000 / 60) : 'N/A';

            return [
                log.full_name,
                checkInTime.toLocaleString(),
                `${log.check_in_lat}, ${log.check_in_lng}`,
                checkOutTime ? checkOutTime.toLocaleString() : 'Still Checked In',
                checkOutTime ? `${log.check_out_lat}, ${log.check_out_lng}` : 'N/A',
                duration
            ];
        });

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `attendance_logs_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const displayLogs = filteredLogs.length > 0 || dateFilter.startDate || dateFilter.endDate ? filteredLogs : attendanceLogs;

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Minimal Header */}
            <nav className="bg-white border-b border-gray-200">
                <div className="px-4 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-lg font-semibold text-gray-900">{user.full_name}</h1>
                        <p className="text-xs text-gray-500">Administrator</p>
                    </div>
                    <button onClick={logout} className="text-sm text-gray-600 hover:text-gray-900">
                        Logout
                    </button>
                </div>
            </nav>

            <div className="p-4 max-w-4xl mx-auto">
                {/* Tab Navigation */}
                <div className="flex gap-2 mb-6 border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('staff')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'staff'
                            ? 'border-blue-600 text-blue-600'
                            : 'border-transparent text-gray-600 hover:text-gray-900'
                            }`}
                    >
                        Staff
                    </button>
                    <button
                        onClick={() => setActiveTab('attendance')}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'attendance'
                            ? 'border-blue-600 text-blue-600'
                            : 'border-transparent text-gray-600 hover:text-gray-900'
                            }`}
                    >
                        Attendance
                    </button>
                </div>

                {activeTab === 'staff' && (
                    <div className="space-y-6">
                        {/* Staff Form */}
                        <div className="bg-white rounded-lg border border-gray-200 p-6">
                            <h2 className="text-base font-semibold mb-4 text-gray-900">
                                {editingStaff ? 'Edit Staff' : 'Add Staff'}
                            </h2>
                            <form onSubmit={editingStaff ? handleUpdateStaff : handleCreateStaff} className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Full Name"
                                    value={editingStaff ? editingStaff.full_name : newStaff.full_name}
                                    onChange={e => editingStaff
                                        ? setEditingStaff({ ...editingStaff, full_name: e.target.value })
                                        : setNewStaff({ ...newStaff, full_name: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Username"
                                    value={editingStaff ? editingStaff.username : newStaff.username}
                                    onChange={e => editingStaff
                                        ? setEditingStaff({ ...editingStaff, username: e.target.value })
                                        : setNewStaff({ ...newStaff, username: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="password"
                                    placeholder={editingStaff ? "Password (leave blank to keep current)" : "Password"}
                                    value={editingStaff ? (editingStaff.password || '') : newStaff.password}
                                    onChange={e => editingStaff
                                        ? setEditingStaff({ ...editingStaff, password: e.target.value })
                                        : setNewStaff({ ...newStaff, password: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required={!editingStaff}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="Latitude"
                                        value={editingStaff ? editingStaff.assigned_lat : newStaff.assigned_lat}
                                        onChange={e => editingStaff
                                            ? setEditingStaff({ ...editingStaff, assigned_lat: e.target.value })
                                            : setNewStaff({ ...newStaff, assigned_lat: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="Longitude"
                                        value={editingStaff ? editingStaff.assigned_lng : newStaff.assigned_lng}
                                        onChange={e => editingStaff
                                            ? setEditingStaff({ ...editingStaff, assigned_lng: e.target.value })
                                            : setNewStaff({ ...newStaff, assigned_lng: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                </div>
                                <input
                                    type="number"
                                    placeholder="Allowed Radius (meters)"
                                    value={editingStaff ? editingStaff.allowed_radius_meters : newStaff.allowed_radius_meters}
                                    onChange={e => editingStaff
                                        ? setEditingStaff({ ...editingStaff, allowed_radius_meters: e.target.value })
                                        : setNewStaff({ ...newStaff, allowed_radius_meters: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                                    >
                                        {editingStaff ? 'Update' : 'Create'}
                                    </button>
                                    {editingStaff && (
                                        <button
                                            type="button"
                                            onClick={() => setEditingStaff(null)}
                                            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>

                        {/* Staff List */}
                        <div className="bg-white rounded-lg border border-gray-200 p-6">
                            <h2 className="text-base font-semibold mb-4 text-gray-900">Staff List ({staffList.length})</h2>
                            <div className="space-y-2">
                                {Array.isArray(staffList) && staffList.map(staff => (
                                    <div key={staff.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-900 text-sm">{staff.full_name}</p>
                                            <p className="text-xs text-gray-500">@{staff.username}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setEditingStaff(staff)}
                                                className="px-3 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDeleteStaff(staff.id)}
                                                className="px-3 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {Array.isArray(staffList) && staffList.length === 0 && (
                                    <p className="text-center text-sm text-gray-500 py-8">No staff members yet</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'attendance' && (
                    <div className="bg-white rounded-lg border border-gray-200 p-6">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-base font-semibold text-gray-900">
                                Attendance Logs ({displayLogs.length})
                            </h2>
                            <button
                                onClick={downloadCSV}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                            >
                                Download CSV
                            </button>
                        </div>

                        {/* Date Filter */}
                        <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-xs font-medium text-gray-700 mb-3">Filter by Date</p>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="flex-1">
                                    <input
                                        type="date"
                                        value={dateFilter.startDate}
                                        onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="date"
                                        value={dateFilter.endDate}
                                        onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                                {(dateFilter.startDate || dateFilter.endDate) && (
                                    <button
                                        onClick={clearDateFilter}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Logs List */}
                        <div className="space-y-2">
                            {Array.isArray(displayLogs) && displayLogs.map(log => {
                                const checkInTime = new Date(log.check_in_time);
                                const checkOutTime = log.check_out_time ? new Date(log.check_out_time) : null;
                                const duration = checkOutTime
                                    ? Math.round((checkOutTime - checkInTime) / 1000 / 60)
                                    : null;

                                return (
                                    <div key={log.id} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                                        <div className="flex justify-between items-start mb-3">
                                            <p className="font-medium text-gray-900 text-sm">{log.full_name}</p>
                                            <button
                                                onClick={async () => {
                                                    if (window.confirm('Delete this log?')) {
                                                        try {
                                                            await axios.delete(`${API_URL}/api/admin/attendance/${log.id}`);
                                                            fetchAttendance();
                                                        } catch (error) {
                                                            alert('Error: ' + (error.response?.data?.error || error.message));
                                                        }
                                                    }
                                                }}
                                                className="text-xs text-red-600 hover:bg-red-50 px-2 py-1 rounded"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                        <div className="space-y-2 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="flex items-center gap-1 text-green-600 font-medium">
                                                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                                    In:
                                                </span>
                                                <span className="text-gray-700">{checkInTime.toLocaleString()}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {checkOutTime ? (
                                                    <>
                                                        <span className="flex items-center gap-1 text-blue-600 font-medium">
                                                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                                                            Out:
                                                        </span>
                                                        <span className="text-gray-700">{checkOutTime.toLocaleString()}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="flex items-center gap-1 text-yellow-600 font-medium">
                                                            <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                                                            Out:
                                                        </span>
                                                        <span className="text-yellow-700 font-medium">Still checked in</span>
                                                    </>
                                                )}
                                            </div>
                                            {duration !== null && (
                                                <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                                                    <span className="text-gray-500">Duration:</span>
                                                    <span className="text-gray-700 font-medium">{Math.floor(duration / 60)}h {duration % 60}m</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            {Array.isArray(displayLogs) && displayLogs.length === 0 && (
                                <p className="text-center text-sm text-gray-500 py-8">
                                    {dateFilter.startDate || dateFilter.endDate ? 'No logs found for selected dates' : 'No attendance logs yet'}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
