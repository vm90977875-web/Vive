import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Megaphone,
  RefreshCw,
  Search,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  aggregateDailyActivity,
  aggregatePlatformSplit,
  aggregatePresetCounts,
  aggregateToolCounts,
  type AdBannerRecord,
  type AnalyticsEventRecord,
  type UserProfileRecord,
} from '../../lib/analyticsHelpers';
import {
  fetchAllUsersForAdmin,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  subscribeAllAdsForAdmin,
  subscribeRecentAnalyticsForAdmin,
} from '../../lib/firebase';
import { AdManagerPanel } from './AdManagerPanel';

interface AdminDashboardProps {
  adminEmail: string;
}

type AdminTab = 'overview' | 'users' | 'activity' | 'ads';

export function AdminDashboard({ adminEmail }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [events, setEvents] = useState<AnalyticsEventRecord[]>([]);
  const [ads, setAds] = useState<AdBannerRecord[]>([]);

  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);
  const [loadingEvents, setLoadingEvents] = useState<boolean>(true);
  const [loadingAds, setLoadingAds] = useState<boolean>(true);
  const [userSearch, setUserSearch] = useState<string>('');
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const list = await fetchAllUsersForAdmin();
      setUsers(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch users.');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();

    const unsubEvents = subscribeRecentAnalyticsForAdmin(
      (list) => {
        setEvents(list);
        setLoadingEvents(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoadingEvents(false);
      },
    );

    const unsubAds = subscribeAllAdsForAdmin(
      (list) => {
        setAds(list);
        setLoadingAds(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoadingAds(false);
      },
    );

    return () => {
      unsubEvents();
      unsubAds();
    };
  }, []);

  const totalVisits = useMemo(
    () => users.reduce((acc, u) => acc + u.totalVisits, 0),
    [users],
  );
  const totalExports = useMemo(
    () => users.reduce((acc, u) => acc + u.totalExports, 0),
    [users],
  );
  const activeAdsCount = useMemo(
    () => ads.filter((a) => a.active).length,
    [ads],
  );

  const platformSplit = useMemo(() => aggregatePlatformSplit(events), [events]);
  const topTools = useMemo(() => aggregateToolCounts(events).slice(0, 6), [events]);
  const topPresets = useMemo(
    () => aggregatePresetCounts(events).slice(0, 6),
    [events],
  );
  const dailySeries = useMemo(
    () => aggregateDailyActivity(events, chartDays),
    [events, chartDays],
  );

  const maxDailyCount = useMemo(() => {
    let m = 1;
    for (const d of dailySeries) {
      m = Math.max(m, d.visits, d.exports);
    }
    return m;
  }, [dailySeries]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  const formatTime = (d: Date | null) => {
    if (!d) return '—';
    return d.toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {FIREBASE_PROJECT_ID} · {FIRESTORE_DATABASE_ID.slice(0, 26)}…
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display mt-0.5">
            FormReady Studio Admin Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-slate-600 dark:text-slate-300">
            Signed in as <strong className="font-semibold">{adminEmail}</strong>
          </span>
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Users</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {(
          [
            { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            { id: 'activity', label: `Live Activity (${events.length})`, icon: Activity },
            { id: 'ads', label: `Ad Manager (${ads.length})`, icon: Megaphone },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Registered Students
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {loadingUsers ? '…' : users.length.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total App &amp; Web Visits
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {loadingUsers ? '…' : totalVisits.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Document Exports
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {loadingUsers ? '…' : totalExports.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Active Ad Placements
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {loadingAds ? '…' : `${activeAdsCount} / ${ads.length}`}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Daily / Weekly Activity SVG Chart + Platform Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    Daily Visitors &amp; Exports
                  </h2>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
                      Visits
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                      Exports
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {[7, 14].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setChartDays(d as 7 | 14)}
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        chartDays === d
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {d} Days
                    </button>
                  ))}
                </div>
              </div>

              {loadingEvents ? (
                <div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ) : (
                <div className="overflow-x-auto">
                  <div
                    className="grid gap-2 items-end h-52 min-w-[480px] pt-6"
                    style={{
                      gridTemplateColumns: `repeat(${dailySeries.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {dailySeries.map((day) => {
                      const vHeight = Math.max(4, Math.round((day.visits / maxDailyCount) * 145));
                      const eHeight = Math.max(4, Math.round((day.exports / maxDailyCount) * 145));
                      return (
                        <div
                          key={day.dateKey}
                          className="flex flex-col items-center gap-2 h-full justify-end"
                        >
                          <div className="flex items-end gap-1 h-40">
                            <div
                              title={`${day.label}: ${day.visits} visits`}
                              className="w-3 sm:w-4 rounded-t bg-indigo-600 transition-all"
                              style={{ height: `${vHeight}px` }}
                            />
                            <div
                              title={`${day.label}: ${day.exports} exports`}
                              className="w-3 sm:w-4 rounded-t bg-emerald-500 transition-all"
                              style={{ height: `${eHeight}px` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate max-w-full">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Platform Split & Top Exam Presets */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Smartphone className="w-4 h-4 text-indigo-600" />
                  <span>Android vs Web Usage Split</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Based on last {events.length} telemetry events
                </p>

                <div className="mt-4 space-y-2">
                  <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${platformSplit.androidPct}%` }}
                    />
                    <div
                      className="bg-indigo-600 h-full"
                      style={{ width: `${platformSplit.webPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Android: {platformSplit.android} ({platformSplit.androidPct}%)
                    </span>
                    <span className="text-indigo-700 dark:text-indigo-400 font-semibold">
                      Web: {platformSplit.web} ({platformSplit.webPct}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  Popular Exam Presets
                </h3>
                {topPresets.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No exam preset exports logged yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {topPresets.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-700 dark:text-slate-300 truncate pr-3">
                          {item.name}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Most-Used Tools Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
              Most-Used Document Tools
            </h2>
            {topTools.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tool usage events from Web and Android will appear here automatically.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {topTools.map((tool) => {
                  const maxCount = topTools[0].count || 1;
                  const pct = Math.round((tool.count / maxCount) * 100);
                  return (
                    <div key={tool.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {tool.name}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {tool.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
              Registered Users Directory
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search users by name or email"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          {loadingUsers ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-10 rounded bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No registered users match your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">User</th>
                    <th className="py-3 px-4 font-medium">Language</th>
                    <th className="py-3 px-4 font-medium text-right">Visits</th>
                    <th className="py-3 px-4 font-medium text-right">Exports</th>
                    <th className="py-3 px-4 font-medium text-right">Last Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr
                      key={u.userId}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt={u.displayName}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
                              {u.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {u.displayName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                        {u.preferredLanguage}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {u.totalVisits.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {u.totalExports.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTime(u.lastActiveAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
              Live Cross-Platform Activity Stream
            </h2>
          </div>

          {loadingEvents ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-10 rounded bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No analytics events recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Tool / Event</th>
                    <th className="py-3 px-4 font-medium">Student</th>
                    <th className="py-3 px-4 font-medium">Preset</th>
                    <th className="py-3 px-4 font-medium text-right">Size</th>
                    <th className="py-3 px-4 font-medium">Platform</th>
                    <th className="py-3 px-4 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {events.slice(0, 60).map((ev) => (
                    <tr
                      key={ev.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {ev.toolName}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {ev.eventType}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {ev.userEmail}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {ev.examPreset || '—'}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums">
                        {typeof ev.outputSizeKb === 'number'
                          ? `${ev.outputSizeKb} KB`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span
                          className={
                            ev.platform === 'android'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-indigo-700 dark:text-indigo-400'
                          }
                        >
                          {ev.platform === 'android' ? 'Android' : 'Web'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTime(ev.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'ads' && <AdManagerPanel ads={ads} loading={loadingAds} />}
    </div>
  );
}
