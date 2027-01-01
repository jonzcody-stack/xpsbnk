import React, { useState, useCallback, useMemo } from 'react';
import { BasePropertyComponent, flat } from 'admin-bro';
import {
  Box,
  Button,
  FormGroup,
  FormMessage,
  Icon,
  Label,
} from '@admin-bro/design-system';

const STATUS_STYLES = {
  pending: { bg: '#FEF3C7', color: '#92400E', border: '#F59E0B', label: 'PENDING' },
  approved: { bg: '#D1FAE5', color: '#065F46', border: '#10B981', label: 'APPROVED' },
  successful: { bg: '#D1FAE5', color: '#065F46', border: '#10B981', label: 'SUCCESSFUL' },
  completed: { bg: '#D1FAE5', color: '#065F46', border: '#10B981', label: 'SUCCESSFUL' },
  verified: { bg: '#D1FAE5', color: '#065F46', border: '#10B981', label: 'APPROVED' },
  processing: { bg: '#FEF3C7', color: '#92400E', border: '#F59E0B', label: 'PENDING' },
  failed: { bg: '#FEE2E2', color: '#991B1B', border: '#EF4444', label: 'FAILED' },
  declined: { bg: '#FEE2E2', color: '#991B1B', border: '#EF4444', label: 'DECLINED' },
  unread: { bg: '#DBEAFE', color: '#1E40AF', border: '#3B82F6', label: 'UNREAD' },
  read: { bg: '#E2E8F0', color: '#334155', border: '#94A3B8', label: 'READ' },
};

const SECTION_LABELS = {
  deposits: 'Deposits',
  withdrawals: 'Withdrawals',
  loans: 'Loans',
  transactions: 'Transactions',
  notifications: 'Notifications',
};

function formatCurrency(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '';
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(val) {
  if (!val) return '';
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function removeSubProperty(record, subPropertyPath) {
  const populated = record.populated || {};
  const populatedKeyMap = Object.keys(populated).reduce((memo, key) => {
    memo[key] = key;
    return memo;
  }, {});
  const newPopulatedKeyMap = flat.removePath(populatedKeyMap, subPropertyPath);
  const newPopulated = Object.entries(newPopulatedKeyMap).reduce((memo, [newKey, oldKey]) => {
    memo[newKey] = oldKey && populated[String(oldKey)];
    return memo;
  }, {});
  return {
    ...record,
    params: flat.removePath(record.params, subPropertyPath),
    populated: newPopulated,
  };
}

function getNormalizedStatus(item, path) {
  const raw = String(item && item.status ? item.status : 'pending').trim().toLowerCase();
  if (path === 'transactions') {
    if (['successful', 'completed', 'approved', 'verified'].includes(raw)) return 'successful';
    if (raw === 'failed') return 'failed';
    if (raw === 'declined') return 'declined';
    return 'pending';
  }
  if (path === 'notifications') {
    return raw === 'read' ? 'read' : 'unread';
  }
  if (['approved', 'completed', 'verified', 'successful'].includes(raw)) return 'approved';
  if (['declined', 'failed'].includes(raw)) return 'declined';
  return 'pending';
}

function buildItemSummary(item, path) {
  if (!item || typeof item !== 'object') {
    return { primary: 'New record', secondary: '', amountText: '', statusKey: 'pending' };
  }
  const statusKey = getNormalizedStatus(item, path);
  const dateText = formatShortDate(item.date);

  if (path === 'notifications') {
    return {
      primary: item.title || 'Notification',
      secondary: [item.description ? String(item.description).slice(0, 60) : '', dateText]
        .filter(Boolean)
        .join(' • '),
      amountText: '',
      statusKey,
    };
  }

  const ref = item.reference || item.unique_id || 'Pending Ref';
  const amountText = item.amount !== undefined && item.amount !== null && item.amount !== ''
    ? formatCurrency(item.amount)
    : '';

  if (path === 'deposits') {
    return {
      primary: ref,
      secondary: [item.method || 'Bank Transfer', dateText].filter(Boolean).join(' • '),
      amountText,
      statusKey,
    };
  }

  if (path === 'withdrawals') {
    return {
      primary: ref,
      secondary: [item.method || 'Bank', item.bankName || item.destination || '', dateText]
        .filter(Boolean)
        .join(' • '),
      amountText,
      statusKey,
    };
  }

  if (path === 'loans') {
    return {
      primary: ref,
      secondary: [item.loanType || 'Loan', item.durationMonths ? `${item.durationMonths} mo` : '', dateText]
        .filter(Boolean)
        .join(' • '),
      amountText,
      statusKey,
    };
  }

  // transactions
  const typeLabel = item.type ? String(item.type).toUpperCase() : 'TXN';
  const channelLabel = item.type === 'loan' && (!item.channel || item.channel === 'Online Banking')
    ? 'Loan Application'
    : (item.channel || item.category || '');
  const isInflow = ['credit', 'deposit', 'loan'].includes(String(item.type || '').toLowerCase());
  const signedAmount = amountText ? `${isInflow ? '+' : '-'}${amountText}` : '';

  return {
    primary: ref,
    secondary: [typeLabel, channelLabel, dateText].filter(Boolean).join(' • '),
    amountText: signedAmount,
    statusKey,
  };
}

const CollapsibleArray = (props) => {
  const {
    property,
    record,
    resource,
    onChange,
    filter,
    where,
  } = props;

  const isShow = where === 'show';
  const path = property.path || property.propertyPath;
  const sectionTitle = SECTION_LABELS[path] || property.label || path;
  const error = record && record.errors && record.errors[property.propertyPath];

  const items = useMemo(() => {
    const val = flat.get(record && record.params ? record.params : {}, path);
    return Array.isArray(val) ? val : [];
  }, [record, path]);

  const [sectionOpen, setSectionOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  const summaryStats = useMemo(() => {
    let pending = 0;
    let unread = 0;
    let positive = 0;
    let negative = 0;
    let total = 0;
    items.forEach((item) => {
      const status = getNormalizedStatus(item, path);
      if (status === 'pending') pending++;
      else if (status === 'unread') unread++;
      else if (status === 'approved' || status === 'successful') positive++;
      else if (status === 'declined' || status === 'failed') negative++;
      const num = Number(item && item.amount);
      if (Number.isFinite(num)) total += num;
    });
    return { pending, unread, positive, negative, total };
  }, [items, path]);

  const toggleItem = useCallback((idx) => {
    setExpandedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  }, []);

  const expandAll = useCallback((e) => {
    e.stopPropagation();
    const next = {};
    items.forEach((_, idx) => {
      next[idx] = true;
    });
    setSectionOpen(true);
    setExpandedItems(next);
  }, [items]);

  const collapseAll = useCallback((e) => {
    e.stopPropagation();
    setExpandedItems({});
  }, []);

  const addNew = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const newIndex = items.length;
    const defaultItem = property.subProperties && property.subProperties.length
      ? (path === 'notifications' ? { status: 'pending' } : { status: 'pending' })
      : '';
    const newItems = [...items, defaultItem];
    if (onChange) {
      onChange(path, newItems);
    }
    setSectionOpen(true);
    setExpandedItems((prev) => ({ ...prev, [newIndex]: true }));
    return false;
  }, [items, onChange, path, property.subProperties]);

  const removeItem = useCallback((e, idx) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onChange) return;
    const subPath = `${path}.${idx}`;
    const newRecord = removeSubProperty(record, subPath);
    onChange(newRecord);
    setExpandedItems({});
  }, [onChange, path, record]);

  const pillStyle = (bg, color, border) => ({
    display: 'inline-flex',
    alignItems: 'center',
    padding: '2px 8px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.02em',
    backgroundColor: bg,
    color,
    border: `1px solid ${border}`,
    whiteSpace: 'nowrap',
  });

  return (
    <FormGroup error={Boolean(error)} data-section-id={path}>
      <Box
        style={{
          border: '1px solid #CBD5E1',
          borderRadius: '10px',
          backgroundColor: '#FFFFFF',
          overflow: 'hidden',
          marginTop: '8px',
          marginBottom: '8px',
        }}
      >
        {/* Collapsible Section Header */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={sectionOpen}
          onClick={() => setSectionOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSectionOpen((prev) => !prev);
            }
          }}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '12px 16px',
            backgroundColor: sectionOpen ? '#F1F5F9' : '#F8FAFC',
            cursor: 'pointer',
            userSelect: 'none',
            borderBottom: sectionOpen ? '1px solid #CBD5E1' : 'none',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                width: '20px',
                height: '20px',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13px',
                fontWeight: 700,
                color: '#334155',
              }}
            >
              {sectionOpen ? '▼' : '▶'}
            </span>
            <Label style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0F172A', cursor: 'pointer' }}>
              {sectionTitle}
            </Label>
            <span style={pillStyle('#E2E8F0', '#1E293B', '#CBD5E1')}>
              {items.length} {items.length === 1 ? 'record' : 'records'}
            </span>
            {summaryStats.pending > 0 && (
              <span style={pillStyle('#FEF3C7', '#92400E', '#F59E0B')}>
                {summaryStats.pending} pending
              </span>
            )}
            {summaryStats.unread > 0 && (
              <span style={pillStyle('#DBEAFE', '#1E40AF', '#3B82F6')}>
                {summaryStats.unread} unread
              </span>
            )}
            {summaryStats.positive > 0 && path !== 'notifications' && (
              <span style={pillStyle('#D1FAE5', '#065F46', '#10B981')}>
                {summaryStats.positive} {path === 'transactions' ? 'successful' : 'approved'}
              </span>
            )}
            {summaryStats.negative > 0 && (
              <span style={pillStyle('#FEE2E2', '#991B1B', '#EF4444')}>
                {summaryStats.negative} declined/failed
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {path !== 'notifications' && items.length > 0 && (
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#334155', fontFamily: 'monospace' }}>
                {formatCurrency(summaryStats.total)}
              </span>
            )}
            {sectionOpen && items.length > 0 && (
              <>
                <Button type="button" size="sm" variant="light" onClick={expandAll}>
                  Expand all
                </Button>
                <Button type="button" size="sm" variant="light" onClick={collapseAll}>
                  Collapse all
                </Button>
              </>
            )}
            {!isShow && (
              <Button type="button" size="sm" variant="primary" onClick={addNew}>
                <Icon icon="Add" />
                Add
              </Button>
            )}
          </div>
        </div>

        {/* Collapsible Section Body */}
        {sectionOpen && (
          <div style={{ padding: '12px' }}>
            {items.length === 0 ? (
              <div style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'center' }}>
                No {sectionTitle.toLowerCase()} yet.
              </div>
            ) : (
              items.map((item, i) => {
                const isItemOpen = Boolean(expandedItems[i]);
                const summary = buildItemSummary(item, path);
                const badge = STATUS_STYLES[summary.statusKey] || STATUS_STYLES.pending;
                const itemProperty = {
                  ...property,
                  path: `${path}.${i}`,
                  label: '',
                  isArray: false,
                  components: undefined,
                };

                return (
                  <div
                    key={`${path}.${i}`}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      marginBottom: '8px',
                      backgroundColor: '#FFFFFF',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Record Accordion Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isItemOpen}
                      onClick={() => toggleItem(i)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleItem(i);
                        }
                      }}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '10px 12px',
                        backgroundColor: isItemOpen ? '#EFF6FF' : '#F8FAFC',
                        cursor: 'pointer',
                        borderBottom: isItemOpen ? '1px solid #DBEAFE' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                          {isItemOpen ? '▼' : '▶'} #{i + 1}
                        </span>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#0F172A',
                          }}
                        >
                          {summary.primary}
                        </span>
                        <span style={pillStyle(badge.bg, badge.color, badge.border)}>
                          {badge.label}
                        </span>
                        {summary.secondary && (
                          <span style={{ fontSize: '12px', color: '#475569' }}>
                            {summary.secondary}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {summary.amountText && (
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontSize: '13px',
                              fontWeight: 700,
                              color: summary.amountText.startsWith('+') ? '#059669' : '#0F172A',
                            }}
                          >
                            {summary.amountText}
                          </span>
                        )}
                        {!isShow && (
                          <Button
                            rounded
                            type="button"
                            size="icon"
                            variant="danger"
                            onClick={(e) => removeItem(e, i)}
                            title="Delete record"
                          >
                            <Icon icon="TrashCan" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Record Form / Show Fields */}
                    {isItemOpen && (
                      <div style={{ padding: '14px 16px' }}>
                        <BasePropertyComponent
                          property={itemProperty}
                          resource={resource}
                          record={record}
                          filter={filter}
                          onChange={onChange}
                          where={where}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {!isShow && (
              <Button
                type="button"
                rounded
                mt="default"
                onClick={addNew}
              >
                <Icon icon="Add" />
                Add new {sectionTitle.slice(0, -1).toLowerCase()}
              </Button>
            )}
          </div>
        )}
      </Box>
      <FormMessage>{error && error.message}</FormMessage>
    </FormGroup>
  );
};

export default CollapsibleArray;

