// Stats dashboard — mirrors the web app's Dashboard, computed by the shared
// computeAnalytics and rendered with lightweight native charts.

import {
  buildJobFilterOptions,
  computeAnalytics,
  filterJobs,
  STAGES,
  STATUS_OPTIONS,
  STATUS_COLORS,
} from '@jobtracker/shared';
import {
  Activity,
  Briefcase,
  Building2,
  CalendarClock,
  Flame,
  Hourglass,
  MapPin,
  MessageSquareReply,
  CircleX,
  Timer,
} from 'lucide-react-native';
import type { ComponentType } from 'react';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChartCard, Donut, HBars, Legend, VBars } from '@/components/charts';
import { FilterChips } from '@/components/FilterChips';
import { Screen } from '@/components/Screen';
import { SheetSwitch, useJobFilters } from '@/context/JobFiltersContext';
import { useJobs } from '@/hooks/useJobs';
import { colors, fonts, radius, sp } from '@/lib/theme';

interface IconProps {
  color: string;
  size: number;
}

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  tint,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  value: string | number;
  sub?: string;
  tint: string;
}) {
  return (
    <View style={styles.kpi}>
      <View style={[styles.kpiIcon, { backgroundColor: `${tint}26` }]}>
        <Icon color={tint} size={17} />
      </View>
      <View style={styles.kpiText}>
        <Text style={styles.kpiLabel}>{label}</Text>
        <Text style={styles.kpiValue}>{value}</Text>
        {sub ? (
          <Text style={styles.kpiSub} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.factRow}>
      <View style={styles.factLabelWrap}>
        <Icon color={colors.primary} size={14} />
        <Text style={styles.factLabel}>{label}</Text>
      </View>
      <Text style={styles.factValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function Stats() {
  const insets = useSafeAreaInsets();
  const { data, isPending, isRefetching, refetch } = useJobs();
  const jobs = data ?? [];
  const { filters, setFilter, clearFilters } = useJobFilters();

  const filterOptions = useMemo(() => buildJobFilterOptions(jobs), [jobs]);
  const filteredJobs = useMemo(() => filterJobs(jobs, filters), [filters, jobs]);
  const a = useMemo(() => computeAnalytics(filteredJobs), [filteredJobs]);
  const hasActiveFilters = Object.values(filters).some(Boolean);

  const statusSegments = a.byStatus.map((s) => ({
    ...s,
    color: STATUS_COLORS[s.name] ?? STATUS_COLORS.Unknown,
  }));
  return (
    <Screen>
      <View style={[styles.titleRow, { paddingTop: insets.top + sp(4) }]}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.titleSubtitle}>
          {a.total} of {jobs.length} applications in the current view.
        </Text>
      </View>

      <View style={{ marginBottom: sp(3) }}>
        <SheetSwitch />
      </View>
      {isPending ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : jobs.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.centerText}>
            Nothing to analyze yet — add applications first.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + sp(6) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressBackgroundColor={colors.cardSolid}
            />
          }
        >
          <View style={styles.filterPanel}>
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>Dashboard filters</Text>
              {hasActiveFilters ? (
                <Pressable onPress={clearFilters} hitSlop={8}>
                  <Text style={styles.clearFilters}>Clear all</Text>
                </Pressable>
              ) : null}
            </View>
            <FilterChips
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(value) => setFilter('status', value)}
              allLabel="All status"
            />
            <FilterChips
              options={STAGES.map((value) => ({ value, label: 'Reached ' + value }))}
              value={filters.stage}
              onChange={(value) => setFilter('stage', value)}
              allLabel="All stages"
              />
              <FilterChips
              options={filterOptions.months}
              value={filters.month}
              onChange={(value) => setFilter('month', value)}
              allLabel="All dates"
            />
            <FilterChips
              options={filterOptions.locations}
              value={filters.location}
              onChange={(value) => setFilter('location', value)}
              allLabel="All cities"
            />
            <FilterChips
              options={filterOptions.jobSites}
              value={filters.jobSite}
              onChange={(value) => setFilter('jobSite', value)}
              allLabel="All sites"
            />
          </View>

          <View style={styles.kpiGrid}>
            <Kpi
              icon={Briefcase}
              label="Total"
              value={a.total}
              sub={`${a.applied} awaiting reply`}
              tint={colors.primary}
            />
            <Kpi
              icon={MessageSquareReply}
              label="Applied"
              value={a.applied}
              sub={`${a.total ? Math.round((a.applied / a.total) * 100) : 0}% of total`}
              tint={colors.primary}
            />
            <Kpi
              icon={Timer}
              label="In process"
              value={a.inProcess}
              sub={`${a.total ? Math.round((a.inProcess / a.total) * 100) : 0}% of total`}
              tint="#f5bf4f"
            />
            <Kpi
              icon={CircleX}
              label="Rejected"
              value={a.rejected}
              sub={`${a.total ? Math.round((a.rejected / a.total) * 100) : 0}% of total`}
              tint="#ef6767"
            />
            <Kpi
              icon={CalendarClock}
              label="Past week"
              value={a.thisWeek}
              sub="last 7 days"
              tint={colors.primary}
            />
          </View>

          <ChartCard title="Applications over time" subtitle="Per week">
            <VBars
              data={a.timeline.slice(-12).map((t) => ({
                label: t.week,
                value: t.count,
              }))}
            />
          </ChartCard>

          <ChartCard title="Status breakdown" subtitle="Where things stand">
            <View style={styles.donutWrap}>
              <Donut
                segments={statusSegments}
                centerLabel={String(a.total)}
                centerSub="total"
              />
            </View>
            <Legend segments={statusSegments} />
          </ChartCard>

          <ChartCard title="Top locations" subtitle="Where you're applying">
            <HBars
              data={a.byLocation.slice(0, 6).map((l) => ({
                label: l.name,
                value: l.value,
                color: colors.primary,
              }))}
            />
          </ChartCard>

          <ChartCard title="By job site" subtitle="Where you find roles">
            <HBars
              data={a.byJobSite.slice(0, 6).map((s) => ({
                label: s.name,
                value: s.value,
                color: colors.primary,
              }))}
            />
          </ChartCard>

          <ChartCard title="Quick facts" subtitle="At a glance">
            <View>
              <Fact
                icon={MapPin}
                label="Top location"
                value={
                  a.facts.topLocation
                    ? `${a.facts.topLocation.name} (${a.facts.topLocation.value})`
                    : '—'
                }
              />
              <Fact
                icon={Building2}
                label="Top job site"
                value={
                  a.facts.topSite
                    ? `${a.facts.topSite.name} (${a.facts.topSite.value})`
                    : '—'
                }
              />
              <Fact
                icon={Flame}
                label="Busiest week"
                value={
                  a.facts.busiestWeek
                    ? `${a.facts.busiestWeek.week} (${a.facts.busiestWeek.count})`
                    : '—'
                }
              />
              <Fact icon={Activity} label="Last applied" value={a.facts.latest} />
              <Fact
                icon={Hourglass}
                label="Longest open"
                value={
                  a.facts.oldestOpen
                    ? `${a.facts.oldestOpen.label} · ${a.facts.oldestOpen.days}d`
                    : '—'
                }
              />
            </View>
          </ChartCard>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    paddingHorizontal: sp(5),
    paddingBottom: sp(3),
    gap: 2,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  titleSubtitle: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  scroll: {
    paddingHorizontal: sp(4),
    gap: sp(3),
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: sp(8),
  },
  centerText: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: sp(3),
  },
  filterPanel: {
    gap: sp(2.5),
    marginHorizontal: -sp(4),
    paddingVertical: sp(3),
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: sp(4),
  },
  filterTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 12.5,
  },
  clearFilters: {
    color: colors.primary,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sp(2.5),
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: sp(3),
  },
  kpiIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  kpiText: {
    flex: 1,
    gap: 0,
  },
  kpiLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 9.5,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 19,
    fontVariant: ['tabular-nums'],
  },
  kpiSub: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 10,
  },
  donutWrap: {
    alignItems: 'center',
  },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sp(3),
    paddingVertical: sp(2.5),
    borderBottomColor: colors.cardBorder,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  factLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sp(2),
  },
  factLabel: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
  factValue: {
    flex: 1,
    textAlign: 'right',
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
});
