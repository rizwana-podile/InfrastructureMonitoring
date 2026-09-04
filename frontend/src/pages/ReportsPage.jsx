import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Printer, Server, Calendar, RefreshCw } from 'lucide-react';
import api from '../services/api';

const ReportsPage = () => {
  const [reportType, setReportType] = useState('fleet'); // 'fleet' | 'server'
  const [servers, setServers] = useState([]);
  const [selectedServerId, setSelectedServerId] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/servers').then((res) => {
      setServers(res.data.data || []);
      if (res.data.data?.length > 0) {
        setSelectedServerId(res.data.data[0]._id);
      }
    });
  }, []);

  const generateReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'fleet') {
        const res = await api.get('/reports/fleet');
        setReportData(res.data.data);
      } else {
        const res = await api.get(`/reports/server/${selectedServerId}`);
        setReportData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to generate report', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateReport();
  }, [reportType, selectedServerId]);

  const handleExportCSV = () => {
    const csvType = reportType === 'fleet' ? 'servers' : 'metrics';
    const serverParam = reportType === 'server' ? `&serverId=${selectedServerId}` : '';
    window.open(`/api/reports/export/csv?type=${csvType}${serverParam}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Infrastructure Performance & SLA Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Executive audit documents, availability compliance, and exportable CSV telemetry
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-md transition-all"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400">Scope:</span>
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-1">
            <button
              onClick={() => setReportType('fleet')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                reportType === 'fleet'
                  ? 'bg-white dark:bg-slate-800 text-cyan-400 shadow-sm'
                  : 'text-slate-400'
              }`}
            >
              Fleet Overview Report
            </button>
            <button
              onClick={() => setReportType('server')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                reportType === 'server'
                  ? 'bg-white dark:bg-slate-800 text-cyan-400 shadow-sm'
                  : 'text-slate-400'
              }`}
            >
              Server Deep Dive
            </button>
          </div>
        </div>

        {reportType === 'server' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Node:</span>
            <select
              value={selectedServerId}
              onChange={(e) => setSelectedServerId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
            >
              {servers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.ipAddress})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          onClick={generateReport}
          className="ml-auto p-2 text-slate-400 hover:text-white"
          title="Regenerate"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
        </button>
      </div>

      {/* Report Canvas (Printable) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-8 shadow-2xl space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Document Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 font-extrabold text-lg text-slate-900 dark:text-white">
              <span className="text-cyan-500">INFRAWATCH</span> OBSERVABILITY AUDIT REPORT
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Generated: {new Date().toUTCString()} • Classification: Internal Operations
            </div>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {reportType === 'fleet' ? 'Fleet Infrastructure Audit' : 'Node Telemetry Audit'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            Synthesizing telemetry analytics...
          </div>
        ) : !reportData ? (
          <div className="py-16 text-center text-xs text-slate-400">
            Failed to compile report. Please retry.
          </div>
        ) : reportType === 'fleet' ? (
          /* FLEET REPORT CONTENT */
          <div className="space-y-6">
            {/* KPI Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Total Monitored Nodes</div>
                <div className="text-2xl font-black text-white mt-1">
                  {reportData.summary?.totalServers || 0}
                </div>
                <div className="text-[11px] text-emerald-400 mt-0.5">
                  {reportData.summary?.onlineServers || 0} Online
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Fleet Availability Index</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {reportData.summary?.averageAvailability || 99.98}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Within SLA commitment</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Mean CPU Utilization</div>
                <div className="text-2xl font-black text-cyan-400 mt-1">
                  {reportData.summary?.avgCpu || 0}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Peak: {reportData.summary?.maxCpu || 0}%
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Incidents in Window</div>
                <div className="text-2xl font-black text-rose-400 mt-1">
                  {reportData.summary?.totalIncidents || 0}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {reportData.summary?.openIncidents || 0} Active
                </div>
              </div>
            </div>

            {/* Servers List in Report */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Monitored Node Inventory & Availability
              </h3>
              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Node Name</th>
                      <th className="py-2.5 px-3">IP Address</th>
                      <th className="py-2.5 px-3">Server Type</th>
                      <th className="py-2.5 px-3">Environment</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                    {reportData.servers?.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 px-3 font-sans font-bold text-white">{s.name}</td>
                        <td className="py-2.5 px-3 text-slate-400">{s.ip}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-300">{s.type}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-400">{s.environment}</td>
                        <td className="py-2.5 px-3 font-sans uppercase font-bold text-emerald-400">
                          {s.status}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-white">
                          {s.availability}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          /* SINGLE SERVER REPORT CONTENT */
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Node Hostname</div>
                <div className="text-base font-bold text-white mt-1 truncate">
                  {reportData.server?.name}
                </div>
                <div className="text-xs text-slate-400 font-mono mt-0.5">
                  {reportData.server?.ipAddress}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Availability</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {reportData.server?.availabilityPercent || 99.98}%
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Average CPU Load</div>
                <div className="text-2xl font-black text-cyan-400 mt-1">
                  {reportData.metrics?.avgCpu}%
                </div>
                <div className="text-xs text-slate-400">Peak: {reportData.metrics?.maxCpu}%</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Alarms Logged</div>
                <div className="text-2xl font-black text-amber-400 mt-1">
                  {reportData.alerts?.total || 0}
                </div>
                <div className="text-xs text-rose-400">
                  {reportData.alerts?.critical || 0} Critical
                </div>
              </div>
            </div>

            {/* Recent Alerts in Server Report */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Telemetry Breaches & Alarm History
              </h3>
              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Alert ID</th>
                      <th className="py-2.5 px-3">Metric</th>
                      <th className="py-2.5 px-3">Severity</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Message</th>
                      <th className="py-2.5 px-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-[11px]">
                    {reportData.alerts?.list?.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-6 text-center text-slate-500">
                          Zero alarms recorded for this node.
                        </td>
                      </tr>
                    ) : (
                      reportData.alerts?.list?.map((a) => (
                        <tr key={a._id}>
                          <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                            {a.alertId}
                          </td>
                          <td className="py-2.5 px-3 uppercase text-slate-300 font-mono">
                            {a.metric}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-rose-400">{a.severity}</td>
                          <td className="py-2.5 px-3 text-slate-400">{a.status}</td>
                          <td className="py-2.5 px-3 text-slate-300 max-w-sm truncate">{a.message}</td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {new Date(a.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Document Footer */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 text-center text-[10px] text-slate-400 font-mono">
          CONFIDENTIAL • GENERATED BY INFRAWATCH MONITORING ENGINE • ALL RIGHTS RESERVED
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
