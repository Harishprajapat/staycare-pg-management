import { useState, useEffect, useCallback } from 'react';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import api from '../../api/axios';

export default function ManagePropertiesRoomsPage() {
  const [properties, setProperties] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState('All');
  const [loading, setLoading] = useState(true);

  const [propModal, setPropModal] = useState(false);
  const [propForm, setPropForm] = useState({
    name: '',
    code: '',
    city: 'Bengaluru',
    street: '',
    buildings: 'Block A, Block B',
    phone: '',
  });

  const [roomModal, setRoomModal] = useState(false);
  const [roomForm, setRoomForm] = useState({
    propertyId: '',
    building: 'Block A',
    roomNumber: '',
    floor: 1,
    capacity: 2,
    roomType: 'Double',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [propRes, roomRes] = await Promise.all([
        api.get('/properties'),
        api.get('/properties/rooms', { params: { propertyId: selectedProperty } }),
      ]);
      const props = propRes.data.properties || [];
      setProperties(props);
      setRooms(roomRes.data.rooms || []);
      if (props.length > 0 && !roomForm.propertyId) {
        setRoomForm((prev) => ({ ...prev, propertyId: props[0]._id }));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedProperty, roomForm.propertyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    try {
      await api.post('/properties', {
        name: propForm.name,
        code: propForm.code,
        address: { street: propForm.street, city: propForm.city },
        buildings: propForm.buildings
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean),
        contactInfo: { phone: propForm.phone },
      });
      toast.success('Property created');
      setPropModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      await api.post('/properties/rooms', roomForm);
      toast.success('Room added');
      setRoomModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      navItems={managementNavItems}
      title="Properties & Rooms"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPropModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Property
          </button>
          <button
            onClick={() => setRoomModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Room
          </button>
        </div>
      }
    >
      {/* Properties Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">PG Properties</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-5">Property Name</th>
                <th className="py-2.5 px-4">Code</th>
                <th className="py-2.5 px-4">Buildings</th>
                <th className="py-2.5 px-4">Rooms</th>
                <th className="py-2.5 px-5 text-right">Occupancy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {properties.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.address?.city || 'India'}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">{p.code}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {(p.buildings || []).join(', ')}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">{p.stats?.roomCount ?? 0}</td>
                  <td className="py-3 px-5 text-right text-xs font-medium text-slate-900 tabular-nums">
                    {p.stats?.totalOccupancy ?? 0} / {p.stats?.totalCapacity ?? 0} beds
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rooms & Occupancy Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Rooms & Occupancy</h2>
          <select
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="All">All Properties</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-5">Room</th>
                <th className="py-2.5 px-4">Property</th>
                <th className="py-2.5 px-4">Building & Floor</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Occupancy</th>
                <th className="py-2.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    Loading rooms...
                  </td>
                </tr>
              ) : rooms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    No rooms configured yet.
                  </td>
                </tr>
              ) : (
                rooms.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-medium text-slate-900">Room {r.roomNumber}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{r.propertyId?.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {r.building} · Floor {r.floor}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{r.roomType}</td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800 tabular-nums">
                      {r.occupancy} / {r.capacity} beds
                    </td>
                    <td className="py-3 px-5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium capitalize border ${
                          r.status === 'available'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : r.status === 'full'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Property Modal */}
      {propModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">Add PG Property</h3>
              <button onClick={() => setPropModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProperty} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Property Name"
                value={propForm.name}
                onChange={(e) => setPropForm({ ...propForm, name: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. SC-BLR)"
                  value={propForm.code}
                  onChange={(e) => setPropForm({ ...propForm, code: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={propForm.city}
                  onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <input
                type="text"
                placeholder="Street Address"
                value={propForm.street}
                onChange={(e) => setPropForm({ ...propForm, street: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="Buildings (comma-separated, e.g. Block A, Block B)"
                value={propForm.buildings}
                onChange={(e) => setPropForm({ ...propForm, buildings: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-md bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Save Property
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Room Modal */}
      {roomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">Add Room</h3>
              <button onClick={() => setRoomModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRoom} className="space-y-3">
              <select
                value={roomForm.propertyId}
                onChange={(e) => setRoomForm({ ...roomForm, propertyId: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
              >
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Building (e.g. Block A)"
                  value={roomForm.building}
                  onChange={(e) => setRoomForm({ ...roomForm, building: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  required
                  placeholder="Room Number (e.g. 103)"
                  value={roomForm.roomNumber}
                  onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Floor</label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.floor}
                    onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={roomForm.capacity}
                    onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Type</label>
                  <select
                    value={roomForm.roomType}
                    onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
                    className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Single">Single</option>
                    <option value="Double">Double</option>
                    <option value="Triple">Triple</option>
                    <option value="Four Sharing">4-Sharing</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-md bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Create Room
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
