import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import API_URL from '../config';

const StaffDashboard = () => {
    const { logout, user: authUser } = useAuth();
    const [user, setUser] = useState(authUser);
    const [location, setLocation] = useState(null);
    const [error, setError] = useState('');
    const [distance, setDistance] = useState(null);
    const [isWithinRange, setIsWithinRange] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [checkInTime, setCheckInTime] = useState(null);

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371e3;
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) return;

                const res = await axios.get(`${API_URL}/api/staff/profile`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUser(prev => ({ ...prev, ...res.data }));
            } catch (err) {
                console.error("Failed to fetch profile", err);
            }
        };
        fetchProfile();
    }, []);

    useEffect(() => {
        const fetchStatus = async () => {
            if (!user?.id) return;
            try {
                const res = await axios.get(`${API_URL}/api/staff/status?user_id=${user.id}`);
                setIsCheckedIn(res.data.isCheckedIn);
                setCheckInTime(res.data.checkInTime);
            } catch (err) {
                console.error("Failed to fetch status", err);
            }
        };
        fetchStatus();
    }, [user]);

    useEffect(() => {
        if (navigator.geolocation) {
            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setLocation({ latitude, longitude });

                    if (user && user.assigned_lat && user.assigned_lng) {
                        const dist = calculateDistance(latitude, longitude, user.assigned_lat, user.assigned_lng);
                        setDistance(dist);
                        setIsWithinRange(dist <= (user.allowed_radius_meters || 50));
                    }
                },
                (err) => setError(err.message),
                { enableHighAccuracy: true }
            );
            return () => navigator.geolocation.clearWatch(watchId);
        } else {
            setError("Geolocation is not supported by this browser.");
        }
    }, [user]);

    const handleCheckIn = async () => {
        if (!location) return;
        if (!isWithinRange) {
            setMessage("You are not within the assigned location radius.");
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_URL}/api/staff/check-in`, {
                user_id: user.id,
                location_lat: location.latitude,
                location_lng: location.longitude
            });
            setMessage("Checked in successfully!");
            setIsCheckedIn(true);
            setCheckInTime(new Date().toISOString());
        } catch (error) {
            setMessage("Error checking in: " + (error.response?.data?.error || error.message));
        } finally {
            setLoading(false);
        }
    };

    const handleCheckOut = async () => {
        if (!location) return;
        if (!isWithinRange) {
            setMessage("You are not within the assigned location radius.");
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_URL}/api/staff/check-out`, {
                user_id: user.id,
                location_lat: location.latitude,
                location_lng: location.longitude
            });
            setMessage("Checked out successfully!");
            setIsCheckedIn(false);
            setCheckInTime(null);
        } catch (error) {
            setMessage("Error checking out: " + (error.response?.data?.error || error.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Minimal Header */}
            <nav className="bg-white border-b border-gray-200">
                <div className="px-4 py-4 flex justify-between items-center max-w-md mx-auto">
                    <div>
                        <h1 className="text-lg font-semibold text-gray-900">{user?.full_name}</h1>
                        <p className="text-xs text-gray-500">Staff</p>
                    </div>
                    <button onClick={logout} className="text-sm text-gray-600 hover:text-gray-900">
                        Logout
                    </button>
                </div>
            </nav>

            <div className="p-4 max-w-md mx-auto">
                {/* Status */}
                <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-gray-600">Status</span>
                        <span className={`text-sm font-medium ${isCheckedIn ? 'text-green-600' : 'text-gray-400'}`}>
                            {isCheckedIn ? '● Checked In' : '○ Not Checked In'}
                        </span>
                    </div>
                    {isCheckedIn && checkInTime && (
                        <p className="text-xs text-gray-500">
                            Since {new Date(checkInTime).toLocaleTimeString()}
                        </p>
                    )}
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                        <p className="text-sm text-red-800">{error}</p>
                    </div>
                )}

                {/* Location Info */}
                <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
                    <div className="space-y-4">
                        <div>
                            <p className="text-xs text-gray-500 mb-2">Current Location</p>
                            {location ? (
                                <p className="text-xs font-mono text-gray-700">
                                    {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                                </p>
                            ) : (
                                <p className="text-xs text-gray-400">Getting location...</p>
                            )}
                        </div>

                        {distance !== null && (
                            <div className="pt-4 border-t border-gray-100">
                                <p className="text-xs text-gray-500 mb-2">Distance to Office</p>
                                <div className="flex items-baseline gap-2">
                                    <span className={`text-2xl font-semibold ${isWithinRange ? 'text-green-600' : 'text-red-600'}`}>
                                        {Math.round(distance)}
                                    </span>
                                    <span className="text-sm text-gray-500">meters</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-1">
                                    Allowed: {user?.allowed_radius_meters || 50}m
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                    <button
                        onClick={handleCheckIn}
                        disabled={isCheckedIn || !isWithinRange || loading || !location}
                        className={`w-full py-3 rounded-lg font-medium transition-colors ${!isCheckedIn && isWithinRange && !loading
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                    >
                        {loading ? 'Processing...' : 'Check In'}
                    </button>

                    <button
                        onClick={handleCheckOut}
                        disabled={!isCheckedIn || !isWithinRange || loading || !location}
                        className={`w-full py-3 rounded-lg font-medium transition-colors ${isCheckedIn && isWithinRange && !loading
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                    >
                        {loading ? 'Processing...' : 'Check Out'}
                    </button>
                </div>

                {message && (
                    <div className={`mt-4 p-4 rounded-lg border ${message.includes('successfully')
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                        }`}>
                        <p className="text-sm">{message}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffDashboard;
