// Add/edit application form — one shared screen, mirroring the web dialog.
// Writes straight back to the Google Sheet via the shared client.

import type { Job } from '@jobtracker/shared';
import {
  createEmptyJob,
  buildJobSuggestions,
  findDuplicateApplication,
  formatDate,
  getNextJobId,
  JOB_SITE_OPTIONS,
  LANGUAGE_OPTIONS,
  LOCATION_SUGGESTIONS,
  parseSheetDate,
  STAGES,
  changeJobField,
  STATUS_OPTIONS,
} from '@jobtracker/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, Check, Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useJobFilters } from '@/context/JobFiltersContext';
import { SHEET_NAME } from '@/lib/config';
import { useDeleteJob, useJobs, useSaveJob } from '@/hooks/useJobs';
import { colors, fonts, radius, sp } from '@/lib/theme';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function SuggestionField({
  label,
  value,
  suggestions,
  placeholder,
  error,
  onChange,
}: {
  label: string;
  value: string;
  suggestions: string[];
  placeholder: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const [focused, setFocused] = useState(false);
  const matches = useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    return suggestions
      .filter((item) => !query || item.toLocaleLowerCase().includes(query))
      .filter((item) => item.toLocaleLowerCase() !== query)
      .slice(0, 5);
  }, [suggestions, value]);

  const choose = (item: string) => {
    onChange(item);
    setFocused(false);
  };

  return (
    <Field label={label} error={error}>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          onSubmitEditing={() => matches[0] && choose(matches[0])}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          style={[styles.input, styles.inputWithIcon, error && styles.inputError]}
          returnKeyType={matches.length ? 'next' : 'done'}
        />
        <Search color={colors.textFaint} size={16} style={styles.inputIcon} />
      </View>
      {focused && matches.length > 0 ? (
        <View style={styles.suggestionMenu}>
          <Text style={styles.suggestionHeading}>FROM YOUR APPLICATION HISTORY</Text>
          {matches.map((item, index) => (
            <Pressable
              key={item}
              onPress={() => choose(item)}
              style={({ pressed }) => [
                styles.suggestionRow,
                index === 0 && styles.suggestionRowActive,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.suggestionText, index === 0 && styles.suggestionTextActive]} numberOfLines={1}>
                {item}
              </Text>
              {index === 0 ? <Check color={colors.primary} size={15} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </Field>
  );
}

function OptionPills({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.pillWrap}>
      {options.map((option) => {
        const active = value === option;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(active ? '' : option)}
            style={({ pressed }) => [
              styles.pill,
              active && styles.pillActive,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.pillLabel, active && styles.pillLabelActive]}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function JobForm() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ row?: string; sheet?: string }>();
  const { sheet: selected } = useJobFilters();
  const sheet = params.sheet === 'International' || params.sheet === SHEET_NAME
    ? params.sheet : selected;
  const { data } = useJobs(false, sheet);
  const save = useSaveJob(sheet);
  const remove = useDeleteJob(sheet);

  const jobs = useMemo(() => data ?? [], [data]);
  const editing = useMemo(() => {
    const row = Number(params.row);
    return row ? jobs.find((j) => j.rowNumber === row) : undefined;
  }, [jobs, params.row]);

  const [form, setForm] = useState<Job>(() =>
    editing
      ? { ...editing, dateApplied: formatDate(editing.dateApplied) }
      : {
          ...createEmptyJob(),
          jobId: getNextJobId(jobs, sheet),
          status: 'Applied',
          dateApplied: formatDate(new Date()),
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const busy = save.isPending || remove.isPending;
  const suggestions = useMemo(
    () => ({
      jobTitle: buildJobSuggestions(jobs, 'jobTitle'),
      company: buildJobSuggestions(jobs, 'company'),
      location: buildJobSuggestions(jobs, 'location', LOCATION_SUGGESTIONS),
    }),
    [jobs]
  );
  const duplicate = useMemo(() => {
    if (editing || !form.jobTitle.trim() || !form.company.trim()) return null;
    return findDuplicateApplication(jobs, form);
  }, [editing, form, jobs]);

  const set = (key: keyof Job) => (value: string) =>
    setForm((f) => changeJobField(f, key, value));

  const handleSave = async (allowDuplicate = false) => {
    const nextErrors: Record<string, string> = {};
    if (!form.jobTitle.trim()) nextErrors.jobTitle = 'Required';
    if (!form.company.trim()) nextErrors.company = 'Required';
    if (form.dateApplied && !parseSheetDate(form.dateApplied)) {
      nextErrors.dateApplied = 'Use dd.mm.yyyy';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (!editing && !allowDuplicate) {
      const duplicate = findDuplicateApplication(jobs, form);
      if (duplicate) {
        Alert.alert(
          'Application already exists',
          `${duplicate.jobId} was added on ${formatDate(duplicate.dateApplied)} for ${duplicate.jobTitle} at ${duplicate.company}.`,
          [
            { text: 'Review', style: 'cancel' },
            { text: 'Add anyway', onPress: () => handleSave(true) },
          ]
        );
        return;
      }
    }

    try {
      await save.mutateAsync(form);
      ToastAndroid.show(
        editing ? 'Application updated' : 'Application added',
        ToastAndroid.SHORT
      );
      router.back();
    } catch (err) {
      ToastAndroid.show(
        err instanceof Error ? err.message : 'Could not save to Google Sheets',
        ToastAndroid.LONG
      );
    }
  };

  const handleDelete = () => {
    if (!editing) return;
    Alert.alert(
      'Delete application?',
      `${form.jobId || 'This row'} will be removed from your Google Sheet. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await remove.mutateAsync(editing);
              ToastAndroid.show('Application deleted', ToastAndroid.SHORT);
              router.back();
            } catch (err) {
              ToastAndroid.show(
                err instanceof Error
                  ? err.message
                  : 'Could not delete from Google Sheets',
                ToastAndroid.LONG
              );
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + sp(3) }]}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            {editing ? 'Edit application' : 'Add application'}
          </Text>
          <Text style={styles.subtitle}>
            {editing
              ? `${form.jobId} — changes are written straight to your sheet.`
              : `Adding ${form.jobId} to ${sheet}.`}
          </Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.close}>
          <X color={colors.textMuted} size={20} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <SuggestionField label="Job Title" value={form.jobTitle} onChange={set('jobTitle')} suggestions={suggestions.jobTitle} placeholder="e.g. Senior Full Stack Developer" error={errors.jobTitle} />

        <SuggestionField label="Company" value={form.company} onChange={set('company')} suggestions={suggestions.company} placeholder="e.g. Proton Mail" error={errors.company} />

        {duplicate ? (
          <View style={styles.duplicateCard} accessibilityLiveRegion="polite">
            <AlertTriangle color={colors.warning} size={20} />
            <View style={styles.duplicateTextBlock}>
              <Text style={styles.duplicateTitle}>This application may already exist</Text>
              <Text style={styles.duplicateText}>
                {duplicate.jobId} was added on {formatDate(duplicate.dateApplied)} for {duplicate.jobTitle} at {duplicate.company}.
              </Text>
            </View>
          </View>
        ) : null}

        <SuggestionField label="Location" value={form.location} onChange={set('location')} suggestions={suggestions.location} placeholder="e.g. Geneva" />

        <Field label="Date Applied" error={errors.dateApplied}>
          <TextInput
            value={String(form.dateApplied)}
            onChangeText={set('dateApplied')}
            placeholder="dd.mm.yyyy"
            placeholderTextColor={colors.textFaint}
            keyboardType="numbers-and-punctuation"
            style={[styles.input, errors.dateApplied && styles.inputError]}
          />
        </Field>

        <Field label="Status">
          <OptionPills
            options={STATUS_OPTIONS}
            value={form.status}
            onChange={set('status')}
          />
        </Field>

        <Field label="Stages reached">
          <View style={styles.pillWrap}>
            {STAGES.map((stage) => {
              const checked = form.stages.includes(stage);
              return (
                <Pressable key={stage} accessibilityRole="checkbox"
                  accessibilityState={{ checked }} disabled={form.status === stage}
                  style={[styles.pill, checked && styles.pillActive]}
                  onPress={() => setForm((f) => ({
                    ...f, stages: checked ? f.stages.filter((s) => s !== stage) : [...f.stages, stage],
                  }))}>
                  <Text style={[styles.pillLabel, checked && styles.pillLabelActive]}>
                    {checked ? '✓ ' : ''}{stage}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field label="Language">
          <OptionPills
            options={LANGUAGE_OPTIONS}
            value={form.language}
            onChange={set('language')}
          />
        </Field>

        <Field label="Job Site">
          <OptionPills
            options={JOB_SITE_OPTIONS}
            value={form.jobSite}
            onChange={set('jobSite')}
          />
        </Field>

        <Field label="Job URL">
          <TextInput
            value={form.jobUrl}
            onChangeText={set('jobUrl')}
            placeholder="https://..."
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            keyboardType="url"
            style={styles.input}
          />
        </Field>

        <Field label="Rejection Reason">
          <TextInput
            value={form.rejectionReason}
            onChangeText={set('rejectionReason')}
            placeholder="Optional note about why the application was rejected"
            placeholderTextColor={colors.textFaint}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.input, styles.textArea]}
          />
        </Field>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + sp(3) }]}>
        {editing ? (
          <Pressable
            onPress={handleDelete}
            disabled={busy}
            style={({ pressed }) => [
              styles.deleteBtn,
              (pressed || busy) && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.deleteLabel}>Delete</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => router.back()}
          disabled={busy}
          style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.cancelLabel}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => handleSave()}
          disabled={busy}
          style={({ pressed }) => [
            styles.saveBtn,
            (pressed || busy) && { opacity: 0.8 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onPrimary} size="small" />
          ) : (
            <Text style={styles.saveLabel}>
              {editing ? 'Save changes' : 'Add application'}
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: sp(5),
    paddingBottom: sp(3),
    gap: sp(3),
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  close: {
    padding: sp(1),
    marginTop: 2,
  },
  scroll: {
    paddingHorizontal: sp(5),
    paddingBottom: sp(6),
    gap: sp(4),
  },
  field: {
    gap: sp(1.5),
  },
  fieldLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  fieldError: {
    color: colors.danger,
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  duplicateCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: sp(3),
    backgroundColor: colors.warningDim,
    borderColor: colors.warningBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: sp(3.5),
  },
  duplicateTextBlock: {
    flex: 1,
    gap: sp(1),
  },
  duplicateTitle: {
    color: colors.warningText,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  duplicateText: {
    color: colors.warningTextMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingHorizontal: sp(3),
    paddingVertical: sp(2.75),
  },
  inputError: {
    borderColor: colors.danger,
  },
  textArea: {
    minHeight: 96,
    paddingTop: sp(3),
  },
  inputWrap: {
    position: 'relative',
  },
  inputWithIcon: {
    paddingRight: sp(10),
  },
  inputIcon: {
    position: 'absolute',
    right: sp(3),
    top: 15,
  },
  suggestionMenu: {
    marginTop: -sp(0.5),
    backgroundColor: colors.cardSolid,
    borderColor: colors.primaryBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: sp(1.5),
  },
  suggestionHeading: {
    color: colors.textFaint,
    fontFamily: fonts.semibold,
    fontSize: 9,
    letterSpacing: 1,
    paddingHorizontal: sp(2),
    paddingVertical: sp(1.5),
  },
  suggestionRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sp(2),
    borderRadius: radius.sm,
    paddingHorizontal: sp(2.5),
  },
  suggestionRowActive: {
    backgroundColor: colors.primaryDim,
  },
  suggestionText: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  suggestionTextActive: {
    color: colors.primary,
    fontFamily: fonts.medium,
  },
  row: {
    flexDirection: 'row',
    gap: sp(3),
  },
  rowItem: {
    flex: 1,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: sp(2),
  },
  pill: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.full,
    paddingHorizontal: sp(3),
    paddingVertical: sp(1.75),
  },
  pillActive: {
    backgroundColor: colors.primaryDim,
    borderColor: colors.primaryBorder,
  },
  pillLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },
  pillLabelActive: {
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    gap: sp(3),
    paddingHorizontal: sp(5),
    paddingTop: sp(3),
    borderTopColor: colors.cardBorder,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: sp(5),
    minHeight: 48,
  },
  cancelLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.dangerDim,
    paddingHorizontal: sp(4),
    minHeight: 48,
  },
  deleteLabel: {
    color: colors.danger,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  saveBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 48,
  },
  saveLabel: {
    color: colors.onPrimary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
