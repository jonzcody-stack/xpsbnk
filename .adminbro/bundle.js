(function (React, adminBro, designSystem) {
  'use strict';

  function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

  var React__default = /*#__PURE__*/_interopDefaultLegacy(React);

  function ownKeys(object, enumerableOnly) {
    var keys = Object.keys(object);
    if (Object.getOwnPropertySymbols) {
      var symbols = Object.getOwnPropertySymbols(object);
      enumerableOnly && (symbols = symbols.filter(function (sym) {
        return Object.getOwnPropertyDescriptor(object, sym).enumerable;
      })), keys.push.apply(keys, symbols);
    }
    return keys;
  }
  function _objectSpread2(target) {
    for (var i = 1; i < arguments.length; i++) {
      var source = null != arguments[i] ? arguments[i] : {};
      i % 2 ? ownKeys(Object(source), !0).forEach(function (key) {
        _defineProperty(target, key, source[key]);
      }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(target, Object.getOwnPropertyDescriptors(source)) : ownKeys(Object(source)).forEach(function (key) {
        Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(source, key));
      });
    }
    return target;
  }
  function _typeof(obj) {
    "@babel/helpers - typeof";

    return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (obj) {
      return typeof obj;
    } : function (obj) {
      return obj && "function" == typeof Symbol && obj.constructor === Symbol && obj !== Symbol.prototype ? "symbol" : typeof obj;
    }, _typeof(obj);
  }
  function _defineProperty(obj, key, value) {
    if (key in obj) {
      Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
      });
    } else {
      obj[key] = value;
    }
    return obj;
  }
  function _slicedToArray(arr, i) {
    return _arrayWithHoles(arr) || _iterableToArrayLimit(arr, i) || _unsupportedIterableToArray(arr, i) || _nonIterableRest();
  }
  function _toConsumableArray(arr) {
    return _arrayWithoutHoles(arr) || _iterableToArray(arr) || _unsupportedIterableToArray(arr) || _nonIterableSpread();
  }
  function _arrayWithoutHoles(arr) {
    if (Array.isArray(arr)) return _arrayLikeToArray(arr);
  }
  function _arrayWithHoles(arr) {
    if (Array.isArray(arr)) return arr;
  }
  function _iterableToArray(iter) {
    if (typeof Symbol !== "undefined" && iter[Symbol.iterator] != null || iter["@@iterator"] != null) return Array.from(iter);
  }
  function _iterableToArrayLimit(arr, i) {
    var _i = arr == null ? null : typeof Symbol !== "undefined" && arr[Symbol.iterator] || arr["@@iterator"];
    if (_i == null) return;
    var _arr = [];
    var _n = true;
    var _d = false;
    var _s, _e;
    try {
      for (_i = _i.call(arr); !(_n = (_s = _i.next()).done); _n = true) {
        _arr.push(_s.value);
        if (i && _arr.length === i) break;
      }
    } catch (err) {
      _d = true;
      _e = err;
    } finally {
      try {
        if (!_n && _i["return"] != null) _i["return"]();
      } finally {
        if (_d) throw _e;
      }
    }
    return _arr;
  }
  function _unsupportedIterableToArray(o, minLen) {
    if (!o) return;
    if (typeof o === "string") return _arrayLikeToArray(o, minLen);
    var n = Object.prototype.toString.call(o).slice(8, -1);
    if (n === "Object" && o.constructor) n = o.constructor.name;
    if (n === "Map" || n === "Set") return Array.from(o);
    if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return _arrayLikeToArray(o, minLen);
  }
  function _arrayLikeToArray(arr, len) {
    if (len == null || len > arr.length) len = arr.length;
    for (var i = 0, arr2 = new Array(len); i < len; i++) arr2[i] = arr[i];
    return arr2;
  }
  function _nonIterableSpread() {
    throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }
  function _nonIterableRest() {
    throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }

  var STATUS_STYLES = {
    pending: {
      bg: '#FEF3C7',
      color: '#92400E',
      border: '#F59E0B',
      label: 'PENDING'
    },
    approved: {
      bg: '#D1FAE5',
      color: '#065F46',
      border: '#10B981',
      label: 'APPROVED'
    },
    successful: {
      bg: '#D1FAE5',
      color: '#065F46',
      border: '#10B981',
      label: 'SUCCESSFUL'
    },
    completed: {
      bg: '#D1FAE5',
      color: '#065F46',
      border: '#10B981',
      label: 'SUCCESSFUL'
    },
    verified: {
      bg: '#D1FAE5',
      color: '#065F46',
      border: '#10B981',
      label: 'APPROVED'
    },
    processing: {
      bg: '#FEF3C7',
      color: '#92400E',
      border: '#F59E0B',
      label: 'PENDING'
    },
    failed: {
      bg: '#FEE2E2',
      color: '#991B1B',
      border: '#EF4444',
      label: 'FAILED'
    },
    declined: {
      bg: '#FEE2E2',
      color: '#991B1B',
      border: '#EF4444',
      label: 'DECLINED'
    },
    unread: {
      bg: '#DBEAFE',
      color: '#1E40AF',
      border: '#3B82F6',
      label: 'UNREAD'
    },
    read: {
      bg: '#E2E8F0',
      color: '#334155',
      border: '#94A3B8',
      label: 'READ'
    }
  };
  var SECTION_LABELS = {
    deposits: 'Deposits',
    withdrawals: 'Withdrawals',
    loans: 'Loans',
    transactions: 'Transactions',
    notifications: 'Notifications'
  };
  function formatCurrency(val) {
    var num = Number(val);
    if (!Number.isFinite(num)) return '';
    return "$".concat(num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }));
  }
  function formatShortDate(val) {
    if (!val) return '';
    var dt = new Date(val);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
  }
  function removeSubProperty(record, subPropertyPath) {
    var populated = record.populated || {};
    var populatedKeyMap = Object.keys(populated).reduce(function (memo, key) {
      memo[key] = key;
      return memo;
    }, {});
    var newPopulatedKeyMap = adminBro.flat.removePath(populatedKeyMap, subPropertyPath);
    var newPopulated = Object.entries(newPopulatedKeyMap).reduce(function (memo, _ref) {
      var _ref2 = _slicedToArray(_ref, 2),
        newKey = _ref2[0],
        oldKey = _ref2[1];
      memo[newKey] = oldKey && populated[String(oldKey)];
      return memo;
    }, {});
    return _objectSpread2(_objectSpread2({}, record), {}, {
      params: adminBro.flat.removePath(record.params, subPropertyPath),
      populated: newPopulated
    });
  }
  function getNormalizedStatus(item, path) {
    var raw = String(item && item.status ? item.status : 'pending').trim().toLowerCase();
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
    if (!item || _typeof(item) !== 'object') {
      return {
        primary: 'New record',
        secondary: '',
        amountText: '',
        statusKey: 'pending'
      };
    }
    var statusKey = getNormalizedStatus(item, path);
    var dateText = formatShortDate(item.date);
    if (path === 'notifications') {
      return {
        primary: item.title || 'Notification',
        secondary: [item.description ? String(item.description).slice(0, 60) : '', dateText].filter(Boolean).join(' • '),
        amountText: '',
        statusKey: statusKey
      };
    }
    var ref = item.reference || item.unique_id || 'Pending Ref';
    var amountText = item.amount !== undefined && item.amount !== null && item.amount !== '' ? formatCurrency(item.amount) : '';
    if (path === 'deposits') {
      return {
        primary: ref,
        secondary: [item.method || 'Bank Transfer', dateText].filter(Boolean).join(' • '),
        amountText: amountText,
        statusKey: statusKey
      };
    }
    if (path === 'withdrawals') {
      return {
        primary: ref,
        secondary: [item.method || 'Bank', item.bankName || item.destination || '', dateText].filter(Boolean).join(' • '),
        amountText: amountText,
        statusKey: statusKey
      };
    }
    if (path === 'loans') {
      return {
        primary: ref,
        secondary: [item.loanType || 'Loan', item.durationMonths ? "".concat(item.durationMonths, " mo") : '', dateText].filter(Boolean).join(' • '),
        amountText: amountText,
        statusKey: statusKey
      };
    }

    // transactions
    var typeLabel = item.type ? String(item.type).toUpperCase() : 'TXN';
    var channelLabel = item.type === 'loan' && (!item.channel || item.channel === 'Online Banking') ? 'Loan Application' : item.channel || item.category || '';
    var isInflow = ['credit', 'deposit', 'loan'].includes(String(item.type || '').toLowerCase());
    var signedAmount = amountText ? "".concat(isInflow ? '+' : '-').concat(amountText) : '';
    return {
      primary: ref,
      secondary: [typeLabel, channelLabel, dateText].filter(Boolean).join(' • '),
      amountText: signedAmount,
      statusKey: statusKey
    };
  }
  var CollapsibleArray = function CollapsibleArray(props) {
    var property = props.property,
      record = props.record,
      resource = props.resource,
      onChange = props.onChange,
      filter = props.filter,
      where = props.where;
    var isShow = where === 'show';
    var path = property.path || property.propertyPath;
    var sectionTitle = SECTION_LABELS[path] || property.label || path;
    var error = record && record.errors && record.errors[property.propertyPath];
    var items = React.useMemo(function () {
      var val = adminBro.flat.get(record && record.params ? record.params : {}, path);
      return Array.isArray(val) ? val : [];
    }, [record, path]);
    var _useState = React.useState(false),
      _useState2 = _slicedToArray(_useState, 2),
      sectionOpen = _useState2[0],
      setSectionOpen = _useState2[1];
    var _useState3 = React.useState({}),
      _useState4 = _slicedToArray(_useState3, 2),
      expandedItems = _useState4[0],
      setExpandedItems = _useState4[1];
    var summaryStats = React.useMemo(function () {
      var pending = 0;
      var unread = 0;
      var positive = 0;
      var negative = 0;
      var total = 0;
      items.forEach(function (item) {
        var status = getNormalizedStatus(item, path);
        if (status === 'pending') pending++;else if (status === 'unread') unread++;else if (status === 'approved' || status === 'successful') positive++;else if (status === 'declined' || status === 'failed') negative++;
        var num = Number(item && item.amount);
        if (Number.isFinite(num)) total += num;
      });
      return {
        pending: pending,
        unread: unread,
        positive: positive,
        negative: negative,
        total: total
      };
    }, [items, path]);
    var toggleItem = React.useCallback(function (idx) {
      setExpandedItems(function (prev) {
        return _objectSpread2(_objectSpread2({}, prev), {}, _defineProperty({}, idx, !prev[idx]));
      });
    }, []);
    var expandAll = React.useCallback(function (e) {
      e.stopPropagation();
      var next = {};
      items.forEach(function (_, idx) {
        next[idx] = true;
      });
      setSectionOpen(true);
      setExpandedItems(next);
    }, [items]);
    var collapseAll = React.useCallback(function (e) {
      e.stopPropagation();
      setExpandedItems({});
    }, []);
    var addNew = React.useCallback(function (e) {
      e.preventDefault();
      e.stopPropagation();
      var newIndex = items.length;
      var defaultItem = property.subProperties && property.subProperties.length ? path === 'notifications' ? {
        status: 'pending'
      } : {
        status: 'pending'
      } : '';
      var newItems = [].concat(_toConsumableArray(items), [defaultItem]);
      if (onChange) {
        onChange(path, newItems);
      }
      setSectionOpen(true);
      setExpandedItems(function (prev) {
        return _objectSpread2(_objectSpread2({}, prev), {}, _defineProperty({}, newIndex, true));
      });
      return false;
    }, [items, onChange, path, property.subProperties]);
    var removeItem = React.useCallback(function (e, idx) {
      e.preventDefault();
      e.stopPropagation();
      if (!onChange) return;
      var subPath = "".concat(path, ".").concat(idx);
      var newRecord = removeSubProperty(record, subPath);
      onChange(newRecord);
      setExpandedItems({});
    }, [onChange, path, record]);
    var pillStyle = function pillStyle(bg, color, border) {
      return {
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.02em',
        backgroundColor: bg,
        color: color,
        border: "1px solid ".concat(border),
        whiteSpace: 'nowrap'
      };
    };
    return /*#__PURE__*/React__default["default"].createElement(designSystem.FormGroup, {
      error: Boolean(error),
      "data-section-id": path
    }, /*#__PURE__*/React__default["default"].createElement(designSystem.Box, {
      style: {
        border: '1px solid #CBD5E1',
        borderRadius: '10px',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        marginTop: '8px',
        marginBottom: '8px'
      }
    }, /*#__PURE__*/React__default["default"].createElement("div", {
      role: "button",
      tabIndex: 0,
      "aria-expanded": sectionOpen,
      onClick: function onClick() {
        return setSectionOpen(function (prev) {
          return !prev;
        });
      },
      onKeyDown: function onKeyDown(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setSectionOpen(function (prev) {
            return !prev;
          });
        }
      },
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '12px 16px',
        backgroundColor: sectionOpen ? '#F1F5F9' : '#F8FAFC',
        cursor: 'pointer',
        userSelect: 'none',
        borderBottom: sectionOpen ? '1px solid #CBD5E1' : 'none'
      }
    }, /*#__PURE__*/React__default["default"].createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px'
      }
    }, /*#__PURE__*/React__default["default"].createElement("span", {
      "aria-hidden": "true",
      style: {
        display: 'inline-flex',
        width: '20px',
        height: '20px',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '13px',
        fontWeight: 700,
        color: '#334155'
      }
    }, sectionOpen ? '▼' : '▶'), /*#__PURE__*/React__default["default"].createElement(designSystem.Label, {
      style: {
        margin: 0,
        fontSize: '14px',
        fontWeight: 700,
        color: '#0F172A',
        cursor: 'pointer'
      }
    }, sectionTitle), /*#__PURE__*/React__default["default"].createElement("span", {
      style: pillStyle('#E2E8F0', '#1E293B', '#CBD5E1')
    }, items.length, " ", items.length === 1 ? 'record' : 'records'), summaryStats.pending > 0 && /*#__PURE__*/React__default["default"].createElement("span", {
      style: pillStyle('#FEF3C7', '#92400E', '#F59E0B')
    }, summaryStats.pending, " pending"), summaryStats.unread > 0 && /*#__PURE__*/React__default["default"].createElement("span", {
      style: pillStyle('#DBEAFE', '#1E40AF', '#3B82F6')
    }, summaryStats.unread, " unread"), summaryStats.positive > 0 && path !== 'notifications' && /*#__PURE__*/React__default["default"].createElement("span", {
      style: pillStyle('#D1FAE5', '#065F46', '#10B981')
    }, summaryStats.positive, " ", path === 'transactions' ? 'successful' : 'approved'), summaryStats.negative > 0 && /*#__PURE__*/React__default["default"].createElement("span", {
      style: pillStyle('#FEE2E2', '#991B1B', '#EF4444')
    }, summaryStats.negative, " declined/failed")), /*#__PURE__*/React__default["default"].createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }
    }, path !== 'notifications' && items.length > 0 && /*#__PURE__*/React__default["default"].createElement("span", {
      style: {
        fontSize: '12px',
        fontWeight: 700,
        color: '#334155',
        fontFamily: 'monospace'
      }
    }, formatCurrency(summaryStats.total)), sectionOpen && items.length > 0 && /*#__PURE__*/React__default["default"].createElement(React__default["default"].Fragment, null, /*#__PURE__*/React__default["default"].createElement(designSystem.Button, {
      type: "button",
      size: "sm",
      variant: "light",
      onClick: expandAll
    }, "Expand all"), /*#__PURE__*/React__default["default"].createElement(designSystem.Button, {
      type: "button",
      size: "sm",
      variant: "light",
      onClick: collapseAll
    }, "Collapse all")), !isShow && /*#__PURE__*/React__default["default"].createElement(designSystem.Button, {
      type: "button",
      size: "sm",
      variant: "primary",
      onClick: addNew
    }, /*#__PURE__*/React__default["default"].createElement(designSystem.Icon, {
      icon: "Add"
    }), "Add"))), sectionOpen && /*#__PURE__*/React__default["default"].createElement("div", {
      style: {
        padding: '12px'
      }
    }, items.length === 0 ? /*#__PURE__*/React__default["default"].createElement("div", {
      style: {
        padding: '12px',
        fontSize: '13px',
        color: '#64748B',
        textAlign: 'center'
      }
    }, "No ", sectionTitle.toLowerCase(), " yet.") : items.map(function (item, i) {
      var isItemOpen = Boolean(expandedItems[i]);
      var summary = buildItemSummary(item, path);
      var badge = STATUS_STYLES[summary.statusKey] || STATUS_STYLES.pending;
      var itemProperty = _objectSpread2(_objectSpread2({}, property), {}, {
        path: "".concat(path, ".").concat(i),
        label: '',
        isArray: false,
        components: undefined
      });
      return /*#__PURE__*/React__default["default"].createElement("div", {
        key: "".concat(path, ".").concat(i),
        style: {
          border: '1px solid #E2E8F0',
          borderRadius: '8px',
          marginBottom: '8px',
          backgroundColor: '#FFFFFF',
          overflow: 'hidden'
        }
      }, /*#__PURE__*/React__default["default"].createElement("div", {
        role: "button",
        tabIndex: 0,
        "aria-expanded": isItemOpen,
        onClick: function onClick() {
          return toggleItem(i);
        },
        onKeyDown: function onKeyDown(e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleItem(i);
          }
        },
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '10px 12px',
          backgroundColor: isItemOpen ? '#EFF6FF' : '#F8FAFC',
          cursor: 'pointer',
          borderBottom: isItemOpen ? '1px solid #DBEAFE' : 'none'
        }
      }, /*#__PURE__*/React__default["default"].createElement("div", {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          minWidth: 0
        }
      }, /*#__PURE__*/React__default["default"].createElement("span", {
        style: {
          fontSize: '12px',
          fontWeight: 700,
          color: '#475569'
        }
      }, isItemOpen ? '▼' : '▶', " #", i + 1), /*#__PURE__*/React__default["default"].createElement("span", {
        style: {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontWeight: 700,
          color: '#0F172A'
        }
      }, summary.primary), /*#__PURE__*/React__default["default"].createElement("span", {
        style: pillStyle(badge.bg, badge.color, badge.border)
      }, badge.label), summary.secondary && /*#__PURE__*/React__default["default"].createElement("span", {
        style: {
          fontSize: '12px',
          color: '#475569'
        }
      }, summary.secondary)), /*#__PURE__*/React__default["default"].createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }
      }, summary.amountText && /*#__PURE__*/React__default["default"].createElement("span", {
        style: {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontWeight: 700,
          color: summary.amountText.startsWith('+') ? '#059669' : '#0F172A'
        }
      }, summary.amountText), !isShow && /*#__PURE__*/React__default["default"].createElement(designSystem.Button, {
        rounded: true,
        type: "button",
        size: "icon",
        variant: "danger",
        onClick: function onClick(e) {
          return removeItem(e, i);
        },
        title: "Delete record"
      }, /*#__PURE__*/React__default["default"].createElement(designSystem.Icon, {
        icon: "TrashCan"
      })))), isItemOpen && /*#__PURE__*/React__default["default"].createElement("div", {
        style: {
          padding: '14px 16px'
        }
      }, /*#__PURE__*/React__default["default"].createElement(adminBro.BasePropertyComponent, {
        property: itemProperty,
        resource: resource,
        record: record,
        filter: filter,
        onChange: onChange,
        where: where
      })));
    }), !isShow && /*#__PURE__*/React__default["default"].createElement(designSystem.Button, {
      type: "button",
      rounded: true,
      mt: "default",
      onClick: addNew
    }, /*#__PURE__*/React__default["default"].createElement(designSystem.Icon, {
      icon: "Add"
    }), "Add new ", sectionTitle.slice(0, -1).toLowerCase()))), /*#__PURE__*/React__default["default"].createElement(designSystem.FormMessage, null, error && error.message));
  };

  AdminBro.UserComponents = {};
  AdminBro.UserComponents.Component1 = CollapsibleArray;

})(React, AdminBro, AdminBroDesignSystem);
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVuZGxlLmpzIiwic291cmNlcyI6WyIuLi9hZG1pbi9jb21wb25lbnRzL0NvbGxhcHNpYmxlQXJyYXkuanN4IiwiLmVudHJ5LmpzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCBSZWFjdCwgeyB1c2VTdGF0ZSwgdXNlQ2FsbGJhY2ssIHVzZU1lbW8gfSBmcm9tICdyZWFjdCc7XG5pbXBvcnQgeyBCYXNlUHJvcGVydHlDb21wb25lbnQsIGZsYXQgfSBmcm9tICdhZG1pbi1icm8nO1xuaW1wb3J0IHtcbiAgQm94LFxuICBCdXR0b24sXG4gIEZvcm1Hcm91cCxcbiAgRm9ybU1lc3NhZ2UsXG4gIEljb24sXG4gIExhYmVsLFxufSBmcm9tICdAYWRtaW4tYnJvL2Rlc2lnbi1zeXN0ZW0nO1xuXG5jb25zdCBTVEFUVVNfU1RZTEVTID0ge1xuICBwZW5kaW5nOiB7IGJnOiAnI0ZFRjNDNycsIGNvbG9yOiAnIzkyNDAwRScsIGJvcmRlcjogJyNGNTlFMEInLCBsYWJlbDogJ1BFTkRJTkcnIH0sXG4gIGFwcHJvdmVkOiB7IGJnOiAnI0QxRkFFNScsIGNvbG9yOiAnIzA2NUY0NicsIGJvcmRlcjogJyMxMEI5ODEnLCBsYWJlbDogJ0FQUFJPVkVEJyB9LFxuICBzdWNjZXNzZnVsOiB7IGJnOiAnI0QxRkFFNScsIGNvbG9yOiAnIzA2NUY0NicsIGJvcmRlcjogJyMxMEI5ODEnLCBsYWJlbDogJ1NVQ0NFU1NGVUwnIH0sXG4gIGNvbXBsZXRlZDogeyBiZzogJyNEMUZBRTUnLCBjb2xvcjogJyMwNjVGNDYnLCBib3JkZXI6ICcjMTBCOTgxJywgbGFiZWw6ICdTVUNDRVNTRlVMJyB9LFxuICB2ZXJpZmllZDogeyBiZzogJyNEMUZBRTUnLCBjb2xvcjogJyMwNjVGNDYnLCBib3JkZXI6ICcjMTBCOTgxJywgbGFiZWw6ICdBUFBST1ZFRCcgfSxcbiAgcHJvY2Vzc2luZzogeyBiZzogJyNGRUYzQzcnLCBjb2xvcjogJyM5MjQwMEUnLCBib3JkZXI6ICcjRjU5RTBCJywgbGFiZWw6ICdQRU5ESU5HJyB9LFxuICBmYWlsZWQ6IHsgYmc6ICcjRkVFMkUyJywgY29sb3I6ICcjOTkxQjFCJywgYm9yZGVyOiAnI0VGNDQ0NCcsIGxhYmVsOiAnRkFJTEVEJyB9LFxuICBkZWNsaW5lZDogeyBiZzogJyNGRUUyRTInLCBjb2xvcjogJyM5OTFCMUInLCBib3JkZXI6ICcjRUY0NDQ0JywgbGFiZWw6ICdERUNMSU5FRCcgfSxcbiAgdW5yZWFkOiB7IGJnOiAnI0RCRUFGRScsIGNvbG9yOiAnIzFFNDBBRicsIGJvcmRlcjogJyMzQjgyRjYnLCBsYWJlbDogJ1VOUkVBRCcgfSxcbiAgcmVhZDogeyBiZzogJyNFMkU4RjAnLCBjb2xvcjogJyMzMzQxNTUnLCBib3JkZXI6ICcjOTRBM0I4JywgbGFiZWw6ICdSRUFEJyB9LFxufTtcblxuY29uc3QgU0VDVElPTl9MQUJFTFMgPSB7XG4gIGRlcG9zaXRzOiAnRGVwb3NpdHMnLFxuICB3aXRoZHJhd2FsczogJ1dpdGhkcmF3YWxzJyxcbiAgbG9hbnM6ICdMb2FucycsXG4gIHRyYW5zYWN0aW9uczogJ1RyYW5zYWN0aW9ucycsXG4gIG5vdGlmaWNhdGlvbnM6ICdOb3RpZmljYXRpb25zJyxcbn07XG5cbmZ1bmN0aW9uIGZvcm1hdEN1cnJlbmN5KHZhbCkge1xuICBjb25zdCBudW0gPSBOdW1iZXIodmFsKTtcbiAgaWYgKCFOdW1iZXIuaXNGaW5pdGUobnVtKSkgcmV0dXJuICcnO1xuICByZXR1cm4gYCQke251bS50b0xvY2FsZVN0cmluZygnZW4tVVMnLCB7XG4gICAgbWluaW11bUZyYWN0aW9uRGlnaXRzOiAyLFxuICAgIG1heGltdW1GcmFjdGlvbkRpZ2l0czogMixcbiAgfSl9YDtcbn1cblxuZnVuY3Rpb24gZm9ybWF0U2hvcnREYXRlKHZhbCkge1xuICBpZiAoIXZhbCkgcmV0dXJuICcnO1xuICBjb25zdCBkdCA9IG5ldyBEYXRlKHZhbCk7XG4gIGlmIChOdW1iZXIuaXNOYU4oZHQuZ2V0VGltZSgpKSkgcmV0dXJuICcnO1xuICByZXR1cm4gZHQudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1VUycsIHtcbiAgICBtb250aDogJ3Nob3J0JyxcbiAgICBkYXk6ICcyLWRpZ2l0JyxcbiAgICB5ZWFyOiAnbnVtZXJpYycsXG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZW1vdmVTdWJQcm9wZXJ0eShyZWNvcmQsIHN1YlByb3BlcnR5UGF0aCkge1xuICBjb25zdCBwb3B1bGF0ZWQgPSByZWNvcmQucG9wdWxhdGVkIHx8IHt9O1xuICBjb25zdCBwb3B1bGF0ZWRLZXlNYXAgPSBPYmplY3Qua2V5cyhwb3B1bGF0ZWQpLnJlZHVjZSgobWVtbywga2V5KSA9PiB7XG4gICAgbWVtb1trZXldID0ga2V5O1xuICAgIHJldHVybiBtZW1vO1xuICB9LCB7fSk7XG4gIGNvbnN0IG5ld1BvcHVsYXRlZEtleU1hcCA9IGZsYXQucmVtb3ZlUGF0aChwb3B1bGF0ZWRLZXlNYXAsIHN1YlByb3BlcnR5UGF0aCk7XG4gIGNvbnN0IG5ld1BvcHVsYXRlZCA9IE9iamVjdC5lbnRyaWVzKG5ld1BvcHVsYXRlZEtleU1hcCkucmVkdWNlKChtZW1vLCBbbmV3S2V5LCBvbGRLZXldKSA9PiB7XG4gICAgbWVtb1tuZXdLZXldID0gb2xkS2V5ICYmIHBvcHVsYXRlZFtTdHJpbmcob2xkS2V5KV07XG4gICAgcmV0dXJuIG1lbW87XG4gIH0sIHt9KTtcbiAgcmV0dXJuIHtcbiAgICAuLi5yZWNvcmQsXG4gICAgcGFyYW1zOiBmbGF0LnJlbW92ZVBhdGgocmVjb3JkLnBhcmFtcywgc3ViUHJvcGVydHlQYXRoKSxcbiAgICBwb3B1bGF0ZWQ6IG5ld1BvcHVsYXRlZCxcbiAgfTtcbn1cblxuZnVuY3Rpb24gZ2V0Tm9ybWFsaXplZFN0YXR1cyhpdGVtLCBwYXRoKSB7XG4gIGNvbnN0IHJhdyA9IFN0cmluZyhpdGVtICYmIGl0ZW0uc3RhdHVzID8gaXRlbS5zdGF0dXMgOiAncGVuZGluZycpLnRyaW0oKS50b0xvd2VyQ2FzZSgpO1xuICBpZiAocGF0aCA9PT0gJ3RyYW5zYWN0aW9ucycpIHtcbiAgICBpZiAoWydzdWNjZXNzZnVsJywgJ2NvbXBsZXRlZCcsICdhcHByb3ZlZCcsICd2ZXJpZmllZCddLmluY2x1ZGVzKHJhdykpIHJldHVybiAnc3VjY2Vzc2Z1bCc7XG4gICAgaWYgKHJhdyA9PT0gJ2ZhaWxlZCcpIHJldHVybiAnZmFpbGVkJztcbiAgICBpZiAocmF3ID09PSAnZGVjbGluZWQnKSByZXR1cm4gJ2RlY2xpbmVkJztcbiAgICByZXR1cm4gJ3BlbmRpbmcnO1xuICB9XG4gIGlmIChwYXRoID09PSAnbm90aWZpY2F0aW9ucycpIHtcbiAgICByZXR1cm4gcmF3ID09PSAncmVhZCcgPyAncmVhZCcgOiAndW5yZWFkJztcbiAgfVxuICBpZiAoWydhcHByb3ZlZCcsICdjb21wbGV0ZWQnLCAndmVyaWZpZWQnLCAnc3VjY2Vzc2Z1bCddLmluY2x1ZGVzKHJhdykpIHJldHVybiAnYXBwcm92ZWQnO1xuICBpZiAoWydkZWNsaW5lZCcsICdmYWlsZWQnXS5pbmNsdWRlcyhyYXcpKSByZXR1cm4gJ2RlY2xpbmVkJztcbiAgcmV0dXJuICdwZW5kaW5nJztcbn1cblxuZnVuY3Rpb24gYnVpbGRJdGVtU3VtbWFyeShpdGVtLCBwYXRoKSB7XG4gIGlmICghaXRlbSB8fCB0eXBlb2YgaXRlbSAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyBwcmltYXJ5OiAnTmV3IHJlY29yZCcsIHNlY29uZGFyeTogJycsIGFtb3VudFRleHQ6ICcnLCBzdGF0dXNLZXk6ICdwZW5kaW5nJyB9O1xuICB9XG4gIGNvbnN0IHN0YXR1c0tleSA9IGdldE5vcm1hbGl6ZWRTdGF0dXMoaXRlbSwgcGF0aCk7XG4gIGNvbnN0IGRhdGVUZXh0ID0gZm9ybWF0U2hvcnREYXRlKGl0ZW0uZGF0ZSk7XG5cbiAgaWYgKHBhdGggPT09ICdub3RpZmljYXRpb25zJykge1xuICAgIHJldHVybiB7XG4gICAgICBwcmltYXJ5OiBpdGVtLnRpdGxlIHx8ICdOb3RpZmljYXRpb24nLFxuICAgICAgc2Vjb25kYXJ5OiBbaXRlbS5kZXNjcmlwdGlvbiA/IFN0cmluZyhpdGVtLmRlc2NyaXB0aW9uKS5zbGljZSgwLCA2MCkgOiAnJywgZGF0ZVRleHRdXG4gICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgICAgLmpvaW4oJyDigKIgJyksXG4gICAgICBhbW91bnRUZXh0OiAnJyxcbiAgICAgIHN0YXR1c0tleSxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgcmVmID0gaXRlbS5yZWZlcmVuY2UgfHwgaXRlbS51bmlxdWVfaWQgfHwgJ1BlbmRpbmcgUmVmJztcbiAgY29uc3QgYW1vdW50VGV4dCA9IGl0ZW0uYW1vdW50ICE9PSB1bmRlZmluZWQgJiYgaXRlbS5hbW91bnQgIT09IG51bGwgJiYgaXRlbS5hbW91bnQgIT09ICcnXG4gICAgPyBmb3JtYXRDdXJyZW5jeShpdGVtLmFtb3VudClcbiAgICA6ICcnO1xuXG4gIGlmIChwYXRoID09PSAnZGVwb3NpdHMnKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHByaW1hcnk6IHJlZixcbiAgICAgIHNlY29uZGFyeTogW2l0ZW0ubWV0aG9kIHx8ICdCYW5rIFRyYW5zZmVyJywgZGF0ZVRleHRdLmZpbHRlcihCb29sZWFuKS5qb2luKCcg4oCiICcpLFxuICAgICAgYW1vdW50VGV4dCxcbiAgICAgIHN0YXR1c0tleSxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHBhdGggPT09ICd3aXRoZHJhd2FscycpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcHJpbWFyeTogcmVmLFxuICAgICAgc2Vjb25kYXJ5OiBbaXRlbS5tZXRob2QgfHwgJ0JhbmsnLCBpdGVtLmJhbmtOYW1lIHx8IGl0ZW0uZGVzdGluYXRpb24gfHwgJycsIGRhdGVUZXh0XVxuICAgICAgICAuZmlsdGVyKEJvb2xlYW4pXG4gICAgICAgIC5qb2luKCcg4oCiICcpLFxuICAgICAgYW1vdW50VGV4dCxcbiAgICAgIHN0YXR1c0tleSxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHBhdGggPT09ICdsb2FucycpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcHJpbWFyeTogcmVmLFxuICAgICAgc2Vjb25kYXJ5OiBbaXRlbS5sb2FuVHlwZSB8fCAnTG9hbicsIGl0ZW0uZHVyYXRpb25Nb250aHMgPyBgJHtpdGVtLmR1cmF0aW9uTW9udGhzfSBtb2AgOiAnJywgZGF0ZVRleHRdXG4gICAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgICAgLmpvaW4oJyDigKIgJyksXG4gICAgICBhbW91bnRUZXh0LFxuICAgICAgc3RhdHVzS2V5LFxuICAgIH07XG4gIH1cblxuICAvLyB0cmFuc2FjdGlvbnNcbiAgY29uc3QgdHlwZUxhYmVsID0gaXRlbS50eXBlID8gU3RyaW5nKGl0ZW0udHlwZSkudG9VcHBlckNhc2UoKSA6ICdUWE4nO1xuICBjb25zdCBjaGFubmVsTGFiZWwgPSBpdGVtLnR5cGUgPT09ICdsb2FuJyAmJiAoIWl0ZW0uY2hhbm5lbCB8fCBpdGVtLmNoYW5uZWwgPT09ICdPbmxpbmUgQmFua2luZycpXG4gICAgPyAnTG9hbiBBcHBsaWNhdGlvbidcbiAgICA6IChpdGVtLmNoYW5uZWwgfHwgaXRlbS5jYXRlZ29yeSB8fCAnJyk7XG4gIGNvbnN0IGlzSW5mbG93ID0gWydjcmVkaXQnLCAnZGVwb3NpdCcsICdsb2FuJ10uaW5jbHVkZXMoU3RyaW5nKGl0ZW0udHlwZSB8fCAnJykudG9Mb3dlckNhc2UoKSk7XG4gIGNvbnN0IHNpZ25lZEFtb3VudCA9IGFtb3VudFRleHQgPyBgJHtpc0luZmxvdyA/ICcrJyA6ICctJ30ke2Ftb3VudFRleHR9YCA6ICcnO1xuXG4gIHJldHVybiB7XG4gICAgcHJpbWFyeTogcmVmLFxuICAgIHNlY29uZGFyeTogW3R5cGVMYWJlbCwgY2hhbm5lbExhYmVsLCBkYXRlVGV4dF0uZmlsdGVyKEJvb2xlYW4pLmpvaW4oJyDigKIgJyksXG4gICAgYW1vdW50VGV4dDogc2lnbmVkQW1vdW50LFxuICAgIHN0YXR1c0tleSxcbiAgfTtcbn1cblxuY29uc3QgQ29sbGFwc2libGVBcnJheSA9IChwcm9wcykgPT4ge1xuICBjb25zdCB7XG4gICAgcHJvcGVydHksXG4gICAgcmVjb3JkLFxuICAgIHJlc291cmNlLFxuICAgIG9uQ2hhbmdlLFxuICAgIGZpbHRlcixcbiAgICB3aGVyZSxcbiAgfSA9IHByb3BzO1xuXG4gIGNvbnN0IGlzU2hvdyA9IHdoZXJlID09PSAnc2hvdyc7XG4gIGNvbnN0IHBhdGggPSBwcm9wZXJ0eS5wYXRoIHx8IHByb3BlcnR5LnByb3BlcnR5UGF0aDtcbiAgY29uc3Qgc2VjdGlvblRpdGxlID0gU0VDVElPTl9MQUJFTFNbcGF0aF0gfHwgcHJvcGVydHkubGFiZWwgfHwgcGF0aDtcbiAgY29uc3QgZXJyb3IgPSByZWNvcmQgJiYgcmVjb3JkLmVycm9ycyAmJiByZWNvcmQuZXJyb3JzW3Byb3BlcnR5LnByb3BlcnR5UGF0aF07XG5cbiAgY29uc3QgaXRlbXMgPSB1c2VNZW1vKCgpID0+IHtcbiAgICBjb25zdCB2YWwgPSBmbGF0LmdldChyZWNvcmQgJiYgcmVjb3JkLnBhcmFtcyA/IHJlY29yZC5wYXJhbXMgOiB7fSwgcGF0aCk7XG4gICAgcmV0dXJuIEFycmF5LmlzQXJyYXkodmFsKSA/IHZhbCA6IFtdO1xuICB9LCBbcmVjb3JkLCBwYXRoXSk7XG5cbiAgY29uc3QgW3NlY3Rpb25PcGVuLCBzZXRTZWN0aW9uT3Blbl0gPSB1c2VTdGF0ZShmYWxzZSk7XG4gIGNvbnN0IFtleHBhbmRlZEl0ZW1zLCBzZXRFeHBhbmRlZEl0ZW1zXSA9IHVzZVN0YXRlKHt9KTtcblxuICBjb25zdCBzdW1tYXJ5U3RhdHMgPSB1c2VNZW1vKCgpID0+IHtcbiAgICBsZXQgcGVuZGluZyA9IDA7XG4gICAgbGV0IHVucmVhZCA9IDA7XG4gICAgbGV0IHBvc2l0aXZlID0gMDtcbiAgICBsZXQgbmVnYXRpdmUgPSAwO1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgaXRlbXMuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgICAgY29uc3Qgc3RhdHVzID0gZ2V0Tm9ybWFsaXplZFN0YXR1cyhpdGVtLCBwYXRoKTtcbiAgICAgIGlmIChzdGF0dXMgPT09ICdwZW5kaW5nJykgcGVuZGluZysrO1xuICAgICAgZWxzZSBpZiAoc3RhdHVzID09PSAndW5yZWFkJykgdW5yZWFkKys7XG4gICAgICBlbHNlIGlmIChzdGF0dXMgPT09ICdhcHByb3ZlZCcgfHwgc3RhdHVzID09PSAnc3VjY2Vzc2Z1bCcpIHBvc2l0aXZlKys7XG4gICAgICBlbHNlIGlmIChzdGF0dXMgPT09ICdkZWNsaW5lZCcgfHwgc3RhdHVzID09PSAnZmFpbGVkJykgbmVnYXRpdmUrKztcbiAgICAgIGNvbnN0IG51bSA9IE51bWJlcihpdGVtICYmIGl0ZW0uYW1vdW50KTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUobnVtKSkgdG90YWwgKz0gbnVtO1xuICAgIH0pO1xuICAgIHJldHVybiB7IHBlbmRpbmcsIHVucmVhZCwgcG9zaXRpdmUsIG5lZ2F0aXZlLCB0b3RhbCB9O1xuICB9LCBbaXRlbXMsIHBhdGhdKTtcblxuICBjb25zdCB0b2dnbGVJdGVtID0gdXNlQ2FsbGJhY2soKGlkeCkgPT4ge1xuICAgIHNldEV4cGFuZGVkSXRlbXMoKHByZXYpID0+ICh7XG4gICAgICAuLi5wcmV2LFxuICAgICAgW2lkeF06ICFwcmV2W2lkeF0sXG4gICAgfSkpO1xuICB9LCBbXSk7XG5cbiAgY29uc3QgZXhwYW5kQWxsID0gdXNlQ2FsbGJhY2soKGUpID0+IHtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGNvbnN0IG5leHQgPSB7fTtcbiAgICBpdGVtcy5mb3JFYWNoKChfLCBpZHgpID0+IHtcbiAgICAgIG5leHRbaWR4XSA9IHRydWU7XG4gICAgfSk7XG4gICAgc2V0U2VjdGlvbk9wZW4odHJ1ZSk7XG4gICAgc2V0RXhwYW5kZWRJdGVtcyhuZXh0KTtcbiAgfSwgW2l0ZW1zXSk7XG5cbiAgY29uc3QgY29sbGFwc2VBbGwgPSB1c2VDYWxsYmFjaygoZSkgPT4ge1xuICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgc2V0RXhwYW5kZWRJdGVtcyh7fSk7XG4gIH0sIFtdKTtcblxuICBjb25zdCBhZGROZXcgPSB1c2VDYWxsYmFjaygoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGNvbnN0IG5ld0luZGV4ID0gaXRlbXMubGVuZ3RoO1xuICAgIGNvbnN0IGRlZmF1bHRJdGVtID0gcHJvcGVydHkuc3ViUHJvcGVydGllcyAmJiBwcm9wZXJ0eS5zdWJQcm9wZXJ0aWVzLmxlbmd0aFxuICAgICAgPyAocGF0aCA9PT0gJ25vdGlmaWNhdGlvbnMnID8geyBzdGF0dXM6ICdwZW5kaW5nJyB9IDogeyBzdGF0dXM6ICdwZW5kaW5nJyB9KVxuICAgICAgOiAnJztcbiAgICBjb25zdCBuZXdJdGVtcyA9IFsuLi5pdGVtcywgZGVmYXVsdEl0ZW1dO1xuICAgIGlmIChvbkNoYW5nZSkge1xuICAgICAgb25DaGFuZ2UocGF0aCwgbmV3SXRlbXMpO1xuICAgIH1cbiAgICBzZXRTZWN0aW9uT3Blbih0cnVlKTtcbiAgICBzZXRFeHBhbmRlZEl0ZW1zKChwcmV2KSA9PiAoeyAuLi5wcmV2LCBbbmV3SW5kZXhdOiB0cnVlIH0pKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH0sIFtpdGVtcywgb25DaGFuZ2UsIHBhdGgsIHByb3BlcnR5LnN1YlByb3BlcnRpZXNdKTtcblxuICBjb25zdCByZW1vdmVJdGVtID0gdXNlQ2FsbGJhY2soKGUsIGlkeCkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGlmICghb25DaGFuZ2UpIHJldHVybjtcbiAgICBjb25zdCBzdWJQYXRoID0gYCR7cGF0aH0uJHtpZHh9YDtcbiAgICBjb25zdCBuZXdSZWNvcmQgPSByZW1vdmVTdWJQcm9wZXJ0eShyZWNvcmQsIHN1YlBhdGgpO1xuICAgIG9uQ2hhbmdlKG5ld1JlY29yZCk7XG4gICAgc2V0RXhwYW5kZWRJdGVtcyh7fSk7XG4gIH0sIFtvbkNoYW5nZSwgcGF0aCwgcmVjb3JkXSk7XG5cbiAgY29uc3QgcGlsbFN0eWxlID0gKGJnLCBjb2xvciwgYm9yZGVyKSA9PiAoe1xuICAgIGRpc3BsYXk6ICdpbmxpbmUtZmxleCcsXG4gICAgYWxpZ25JdGVtczogJ2NlbnRlcicsXG4gICAgcGFkZGluZzogJzJweCA4cHgnLFxuICAgIGJvcmRlclJhZGl1czogJzk5OXB4JyxcbiAgICBmb250U2l6ZTogJzExcHgnLFxuICAgIGZvbnRXZWlnaHQ6IDcwMCxcbiAgICBsZXR0ZXJTcGFjaW5nOiAnMC4wMmVtJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6IGJnLFxuICAgIGNvbG9yLFxuICAgIGJvcmRlcjogYDFweCBzb2xpZCAke2JvcmRlcn1gLFxuICAgIHdoaXRlU3BhY2U6ICdub3dyYXAnLFxuICB9KTtcblxuICByZXR1cm4gKFxuICAgIDxGb3JtR3JvdXAgZXJyb3I9e0Jvb2xlYW4oZXJyb3IpfSBkYXRhLXNlY3Rpb24taWQ9e3BhdGh9PlxuICAgICAgPEJveFxuICAgICAgICBzdHlsZT17e1xuICAgICAgICAgIGJvcmRlcjogJzFweCBzb2xpZCAjQ0JENUUxJyxcbiAgICAgICAgICBib3JkZXJSYWRpdXM6ICcxMHB4JyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjRkZGRkZGJyxcbiAgICAgICAgICBvdmVyZmxvdzogJ2hpZGRlbicsXG4gICAgICAgICAgbWFyZ2luVG9wOiAnOHB4JyxcbiAgICAgICAgICBtYXJnaW5Cb3R0b206ICc4cHgnLFxuICAgICAgICB9fVxuICAgICAgPlxuICAgICAgICB7LyogQ29sbGFwc2libGUgU2VjdGlvbiBIZWFkZXIgKi99XG4gICAgICAgIDxkaXZcbiAgICAgICAgICByb2xlPVwiYnV0dG9uXCJcbiAgICAgICAgICB0YWJJbmRleD17MH1cbiAgICAgICAgICBhcmlhLWV4cGFuZGVkPXtzZWN0aW9uT3Blbn1cbiAgICAgICAgICBvbkNsaWNrPXsoKSA9PiBzZXRTZWN0aW9uT3BlbigocHJldikgPT4gIXByZXYpfVxuICAgICAgICAgIG9uS2V5RG93bj17KGUpID0+IHtcbiAgICAgICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgICAgc2V0U2VjdGlvbk9wZW4oKHByZXYpID0+ICFwcmV2KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9fVxuICAgICAgICAgIHN0eWxlPXt7XG4gICAgICAgICAgICBkaXNwbGF5OiAnZmxleCcsXG4gICAgICAgICAgICBmbGV4V3JhcDogJ3dyYXAnLFxuICAgICAgICAgICAgYWxpZ25JdGVtczogJ2NlbnRlcicsXG4gICAgICAgICAgICBqdXN0aWZ5Q29udGVudDogJ3NwYWNlLWJldHdlZW4nLFxuICAgICAgICAgICAgZ2FwOiAnMTBweCcsXG4gICAgICAgICAgICBwYWRkaW5nOiAnMTJweCAxNnB4JyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogc2VjdGlvbk9wZW4gPyAnI0YxRjVGOScgOiAnI0Y4RkFGQycsXG4gICAgICAgICAgICBjdXJzb3I6ICdwb2ludGVyJyxcbiAgICAgICAgICAgIHVzZXJTZWxlY3Q6ICdub25lJyxcbiAgICAgICAgICAgIGJvcmRlckJvdHRvbTogc2VjdGlvbk9wZW4gPyAnMXB4IHNvbGlkICNDQkQ1RTEnIDogJ25vbmUnLFxuICAgICAgICAgIH19XG4gICAgICAgID5cbiAgICAgICAgICA8ZGl2IHN0eWxlPXt7IGRpc3BsYXk6ICdmbGV4JywgZmxleFdyYXA6ICd3cmFwJywgYWxpZ25JdGVtczogJ2NlbnRlcicsIGdhcDogJzhweCcgfX0+XG4gICAgICAgICAgICA8c3BhblxuICAgICAgICAgICAgICBhcmlhLWhpZGRlbj1cInRydWVcIlxuICAgICAgICAgICAgICBzdHlsZT17e1xuICAgICAgICAgICAgICAgIGRpc3BsYXk6ICdpbmxpbmUtZmxleCcsXG4gICAgICAgICAgICAgICAgd2lkdGg6ICcyMHB4JyxcbiAgICAgICAgICAgICAgICBoZWlnaHQ6ICcyMHB4JyxcbiAgICAgICAgICAgICAgICBhbGlnbkl0ZW1zOiAnY2VudGVyJyxcbiAgICAgICAgICAgICAgICBqdXN0aWZ5Q29udGVudDogJ2NlbnRlcicsXG4gICAgICAgICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICAgICAgICBmb250V2VpZ2h0OiA3MDAsXG4gICAgICAgICAgICAgICAgY29sb3I6ICcjMzM0MTU1JyxcbiAgICAgICAgICAgICAgfX1cbiAgICAgICAgICAgID5cbiAgICAgICAgICAgICAge3NlY3Rpb25PcGVuID8gJ+KWvCcgOiAn4pa2J31cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDxMYWJlbCBzdHlsZT17eyBtYXJnaW46IDAsIGZvbnRTaXplOiAnMTRweCcsIGZvbnRXZWlnaHQ6IDcwMCwgY29sb3I6ICcjMEYxNzJBJywgY3Vyc29yOiAncG9pbnRlcicgfX0+XG4gICAgICAgICAgICAgIHtzZWN0aW9uVGl0bGV9XG4gICAgICAgICAgICA8L0xhYmVsPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9e3BpbGxTdHlsZSgnI0UyRThGMCcsICcjMUUyOTNCJywgJyNDQkQ1RTEnKX0+XG4gICAgICAgICAgICAgIHtpdGVtcy5sZW5ndGh9IHtpdGVtcy5sZW5ndGggPT09IDEgPyAncmVjb3JkJyA6ICdyZWNvcmRzJ31cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMucGVuZGluZyA+IDAgJiYgKFxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT17cGlsbFN0eWxlKCcjRkVGM0M3JywgJyM5MjQwMEUnLCAnI0Y1OUUwQicpfT5cbiAgICAgICAgICAgICAgICB7c3VtbWFyeVN0YXRzLnBlbmRpbmd9IHBlbmRpbmdcbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgKX1cbiAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMudW5yZWFkID4gMCAmJiAoXG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPXtwaWxsU3R5bGUoJyNEQkVBRkUnLCAnIzFFNDBBRicsICcjM0I4MkY2Jyl9PlxuICAgICAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMudW5yZWFkfSB1bnJlYWRcbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgKX1cbiAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMucG9zaXRpdmUgPiAwICYmIHBhdGggIT09ICdub3RpZmljYXRpb25zJyAmJiAoXG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPXtwaWxsU3R5bGUoJyNEMUZBRTUnLCAnIzA2NUY0NicsICcjMTBCOTgxJyl9PlxuICAgICAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMucG9zaXRpdmV9IHtwYXRoID09PSAndHJhbnNhY3Rpb25zJyA/ICdzdWNjZXNzZnVsJyA6ICdhcHByb3ZlZCd9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICl9XG4gICAgICAgICAgICB7c3VtbWFyeVN0YXRzLm5lZ2F0aXZlID4gMCAmJiAoXG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPXtwaWxsU3R5bGUoJyNGRUUyRTInLCAnIzk5MUIxQicsICcjRUY0NDQ0Jyl9PlxuICAgICAgICAgICAgICAgIHtzdW1tYXJ5U3RhdHMubmVnYXRpdmV9IGRlY2xpbmVkL2ZhaWxlZFxuICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICApfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBzdHlsZT17eyBkaXNwbGF5OiAnZmxleCcsIGFsaWduSXRlbXM6ICdjZW50ZXInLCBnYXA6ICc4cHgnIH19PlxuICAgICAgICAgICAge3BhdGggIT09ICdub3RpZmljYXRpb25zJyAmJiBpdGVtcy5sZW5ndGggPiAwICYmIChcbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9e3sgZm9udFNpemU6ICcxMnB4JywgZm9udFdlaWdodDogNzAwLCBjb2xvcjogJyMzMzQxNTUnLCBmb250RmFtaWx5OiAnbW9ub3NwYWNlJyB9fT5cbiAgICAgICAgICAgICAgICB7Zm9ybWF0Q3VycmVuY3koc3VtbWFyeVN0YXRzLnRvdGFsKX1cbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgKX1cbiAgICAgICAgICAgIHtzZWN0aW9uT3BlbiAmJiBpdGVtcy5sZW5ndGggPiAwICYmIChcbiAgICAgICAgICAgICAgPD5cbiAgICAgICAgICAgICAgICA8QnV0dG9uIHR5cGU9XCJidXR0b25cIiBzaXplPVwic21cIiB2YXJpYW50PVwibGlnaHRcIiBvbkNsaWNrPXtleHBhbmRBbGx9PlxuICAgICAgICAgICAgICAgICAgRXhwYW5kIGFsbFxuICAgICAgICAgICAgICAgIDwvQnV0dG9uPlxuICAgICAgICAgICAgICAgIDxCdXR0b24gdHlwZT1cImJ1dHRvblwiIHNpemU9XCJzbVwiIHZhcmlhbnQ9XCJsaWdodFwiIG9uQ2xpY2s9e2NvbGxhcHNlQWxsfT5cbiAgICAgICAgICAgICAgICAgIENvbGxhcHNlIGFsbFxuICAgICAgICAgICAgICAgIDwvQnV0dG9uPlxuICAgICAgICAgICAgICA8Lz5cbiAgICAgICAgICAgICl9XG4gICAgICAgICAgICB7IWlzU2hvdyAmJiAoXG4gICAgICAgICAgICAgIDxCdXR0b24gdHlwZT1cImJ1dHRvblwiIHNpemU9XCJzbVwiIHZhcmlhbnQ9XCJwcmltYXJ5XCIgb25DbGljaz17YWRkTmV3fT5cbiAgICAgICAgICAgICAgICA8SWNvbiBpY29uPVwiQWRkXCIgLz5cbiAgICAgICAgICAgICAgICBBZGRcbiAgICAgICAgICAgICAgPC9CdXR0b24+XG4gICAgICAgICAgICApfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICB7LyogQ29sbGFwc2libGUgU2VjdGlvbiBCb2R5ICovfVxuICAgICAgICB7c2VjdGlvbk9wZW4gJiYgKFxuICAgICAgICAgIDxkaXYgc3R5bGU9e3sgcGFkZGluZzogJzEycHgnIH19PlxuICAgICAgICAgICAge2l0ZW1zLmxlbmd0aCA9PT0gMCA/IChcbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT17eyBwYWRkaW5nOiAnMTJweCcsIGZvbnRTaXplOiAnMTNweCcsIGNvbG9yOiAnIzY0NzQ4QicsIHRleHRBbGlnbjogJ2NlbnRlcicgfX0+XG4gICAgICAgICAgICAgICAgTm8ge3NlY3Rpb25UaXRsZS50b0xvd2VyQ2FzZSgpfSB5ZXQuXG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgKSA6IChcbiAgICAgICAgICAgICAgaXRlbXMubWFwKChpdGVtLCBpKSA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3QgaXNJdGVtT3BlbiA9IEJvb2xlYW4oZXhwYW5kZWRJdGVtc1tpXSk7XG4gICAgICAgICAgICAgICAgY29uc3Qgc3VtbWFyeSA9IGJ1aWxkSXRlbVN1bW1hcnkoaXRlbSwgcGF0aCk7XG4gICAgICAgICAgICAgICAgY29uc3QgYmFkZ2UgPSBTVEFUVVNfU1RZTEVTW3N1bW1hcnkuc3RhdHVzS2V5XSB8fCBTVEFUVVNfU1RZTEVTLnBlbmRpbmc7XG4gICAgICAgICAgICAgICAgY29uc3QgaXRlbVByb3BlcnR5ID0ge1xuICAgICAgICAgICAgICAgICAgLi4ucHJvcGVydHksXG4gICAgICAgICAgICAgICAgICBwYXRoOiBgJHtwYXRofS4ke2l9YCxcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnJyxcbiAgICAgICAgICAgICAgICAgIGlzQXJyYXk6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgY29tcG9uZW50czogdW5kZWZpbmVkLFxuICAgICAgICAgICAgICAgIH07XG5cbiAgICAgICAgICAgICAgICByZXR1cm4gKFxuICAgICAgICAgICAgICAgICAgPGRpdlxuICAgICAgICAgICAgICAgICAgICBrZXk9e2Ake3BhdGh9LiR7aX1gfVxuICAgICAgICAgICAgICAgICAgICBzdHlsZT17e1xuICAgICAgICAgICAgICAgICAgICAgIGJvcmRlcjogJzFweCBzb2xpZCAjRTJFOEYwJyxcbiAgICAgICAgICAgICAgICAgICAgICBib3JkZXJSYWRpdXM6ICc4cHgnLFxuICAgICAgICAgICAgICAgICAgICAgIG1hcmdpbkJvdHRvbTogJzhweCcsXG4gICAgICAgICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI0ZGRkZGRicsXG4gICAgICAgICAgICAgICAgICAgICAgb3ZlcmZsb3c6ICdoaWRkZW4nLFxuICAgICAgICAgICAgICAgICAgICB9fVxuICAgICAgICAgICAgICAgICAgPlxuICAgICAgICAgICAgICAgICAgICB7LyogUmVjb3JkIEFjY29yZGlvbiBSb3cgKi99XG4gICAgICAgICAgICAgICAgICAgIDxkaXZcbiAgICAgICAgICAgICAgICAgICAgICByb2xlPVwiYnV0dG9uXCJcbiAgICAgICAgICAgICAgICAgICAgICB0YWJJbmRleD17MH1cbiAgICAgICAgICAgICAgICAgICAgICBhcmlhLWV4cGFuZGVkPXtpc0l0ZW1PcGVufVxuICAgICAgICAgICAgICAgICAgICAgIG9uQ2xpY2s9eygpID0+IHRvZ2dsZUl0ZW0oaSl9XG4gICAgICAgICAgICAgICAgICAgICAgb25LZXlEb3duPXsoZSkgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICB0b2dnbGVJdGVtKGkpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgIH19XG4gICAgICAgICAgICAgICAgICAgICAgc3R5bGU9e3tcbiAgICAgICAgICAgICAgICAgICAgICAgIGRpc3BsYXk6ICdmbGV4JyxcbiAgICAgICAgICAgICAgICAgICAgICAgIGZsZXhXcmFwOiAnd3JhcCcsXG4gICAgICAgICAgICAgICAgICAgICAgICBhbGlnbkl0ZW1zOiAnY2VudGVyJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIGp1c3RpZnlDb250ZW50OiAnc3BhY2UtYmV0d2VlbicsXG4gICAgICAgICAgICAgICAgICAgICAgICBnYXA6ICc4cHgnLFxuICAgICAgICAgICAgICAgICAgICAgICAgcGFkZGluZzogJzEwcHggMTJweCcsXG4gICAgICAgICAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGlzSXRlbU9wZW4gPyAnI0VGRjZGRicgOiAnI0Y4RkFGQycsXG4gICAgICAgICAgICAgICAgICAgICAgICBjdXJzb3I6ICdwb2ludGVyJyxcbiAgICAgICAgICAgICAgICAgICAgICAgIGJvcmRlckJvdHRvbTogaXNJdGVtT3BlbiA/ICcxcHggc29saWQgI0RCRUFGRScgOiAnbm9uZScsXG4gICAgICAgICAgICAgICAgICAgICAgfX1cbiAgICAgICAgICAgICAgICAgICAgPlxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9e3sgZGlzcGxheTogJ2ZsZXgnLCBmbGV4V3JhcDogJ3dyYXAnLCBhbGlnbkl0ZW1zOiAnY2VudGVyJywgZ2FwOiAnOHB4JywgbWluV2lkdGg6IDAgfX0+XG4gICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT17eyBmb250U2l6ZTogJzEycHgnLCBmb250V2VpZ2h0OiA3MDAsIGNvbG9yOiAnIzQ3NTU2OScgfX0+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIHtpc0l0ZW1PcGVuID8gJ+KWvCcgOiAn4pa2J30gI3tpICsgMX1cbiAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuXG4gICAgICAgICAgICAgICAgICAgICAgICAgIHN0eWxlPXt7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZm9udEZhbWlseTogJ21vbm9zcGFjZScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb250V2VpZ2h0OiA3MDAsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29sb3I6ICcjMEYxNzJBJyxcbiAgICAgICAgICAgICAgICAgICAgICAgICAgfX1cbiAgICAgICAgICAgICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICAgICAgICAgICAge3N1bW1hcnkucHJpbWFyeX1cbiAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIHN0eWxlPXtwaWxsU3R5bGUoYmFkZ2UuYmcsIGJhZGdlLmNvbG9yLCBiYWRnZS5ib3JkZXIpfT5cbiAgICAgICAgICAgICAgICAgICAgICAgICAge2JhZGdlLmxhYmVsfVxuICAgICAgICAgICAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAge3N1bW1hcnkuc2Vjb25kYXJ5ICYmIChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9e3sgZm9udFNpemU6ICcxMnB4JywgY29sb3I6ICcjNDc1NTY5JyB9fT5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB7c3VtbWFyeS5zZWNvbmRhcnl9XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgICl9XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPXt7IGRpc3BsYXk6ICdmbGV4JywgYWxpZ25JdGVtczogJ2NlbnRlcicsIGdhcDogJzhweCcgfX0+XG4gICAgICAgICAgICAgICAgICAgICAgICB7c3VtbWFyeS5hbW91bnRUZXh0ICYmIChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBzdHlsZT17e1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZm9udEZhbWlseTogJ21vbm9zcGFjZScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZm9udFdlaWdodDogNzAwLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY29sb3I6IHN1bW1hcnkuYW1vdW50VGV4dC5zdGFydHNXaXRoKCcrJykgPyAnIzA1OTY2OScgOiAnIzBGMTcyQScsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfX1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHtzdW1tYXJ5LmFtb3VudFRleHR9XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgICl9XG4gICAgICAgICAgICAgICAgICAgICAgICB7IWlzU2hvdyAmJiAoXG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxCdXR0b25cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByb3VuZGVkXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdHlwZT1cImJ1dHRvblwiXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc2l6ZT1cImljb25cIlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHZhcmlhbnQ9XCJkYW5nZXJcIlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIG9uQ2xpY2s9eyhlKSA9PiByZW1vdmVJdGVtKGUsIGkpfVxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRpdGxlPVwiRGVsZXRlIHJlY29yZFwiXG4gICAgICAgICAgICAgICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8SWNvbiBpY29uPVwiVHJhc2hDYW5cIiAvPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8L0J1dHRvbj5cbiAgICAgICAgICAgICAgICAgICAgICAgICl9XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICAgICAgIHsvKiBFeHBhbmRlZCBSZWNvcmQgRm9ybSAvIFNob3cgRmllbGRzICovfVxuICAgICAgICAgICAgICAgICAgICB7aXNJdGVtT3BlbiAmJiAoXG4gICAgICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT17eyBwYWRkaW5nOiAnMTRweCAxNnB4JyB9fT5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxCYXNlUHJvcGVydHlDb21wb25lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgICAgcHJvcGVydHk9e2l0ZW1Qcm9wZXJ0eX1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgcmVzb3VyY2U9e3Jlc291cmNlfVxuICAgICAgICAgICAgICAgICAgICAgICAgICByZWNvcmQ9e3JlY29yZH1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgZmlsdGVyPXtmaWx0ZXJ9XG4gICAgICAgICAgICAgICAgICAgICAgICAgIG9uQ2hhbmdlPXtvbkNoYW5nZX1cbiAgICAgICAgICAgICAgICAgICAgICAgICAgd2hlcmU9e3doZXJlfVxuICAgICAgICAgICAgICAgICAgICAgICAgLz5cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgKX1cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICApfVxuXG4gICAgICAgICAgICB7IWlzU2hvdyAmJiAoXG4gICAgICAgICAgICAgIDxCdXR0b25cbiAgICAgICAgICAgICAgICB0eXBlPVwiYnV0dG9uXCJcbiAgICAgICAgICAgICAgICByb3VuZGVkXG4gICAgICAgICAgICAgICAgbXQ9XCJkZWZhdWx0XCJcbiAgICAgICAgICAgICAgICBvbkNsaWNrPXthZGROZXd9XG4gICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICA8SWNvbiBpY29uPVwiQWRkXCIgLz5cbiAgICAgICAgICAgICAgICBBZGQgbmV3IHtzZWN0aW9uVGl0bGUuc2xpY2UoMCwgLTEpLnRvTG93ZXJDYXNlKCl9XG4gICAgICAgICAgICAgIDwvQnV0dG9uPlxuICAgICAgICAgICAgKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgKX1cbiAgICAgIDwvQm94PlxuICAgICAgPEZvcm1NZXNzYWdlPntlcnJvciAmJiBlcnJvci5tZXNzYWdlfTwvRm9ybU1lc3NhZ2U+XG4gICAgPC9Gb3JtR3JvdXA+XG4gICk7XG59O1xuXG5leHBvcnQgZGVmYXVsdCBDb2xsYXBzaWJsZUFycmF5O1xuXG4iLCJBZG1pbkJyby5Vc2VyQ29tcG9uZW50cyA9IHt9XG5pbXBvcnQgQ29tcG9uZW50MSBmcm9tICcuLi9hZG1pbi9jb21wb25lbnRzL0NvbGxhcHNpYmxlQXJyYXknXG5BZG1pbkJyby5Vc2VyQ29tcG9uZW50cy5Db21wb25lbnQxID0gQ29tcG9uZW50MSJdLCJuYW1lcyI6WyJTVEFUVVNfU1RZTEVTIiwicGVuZGluZyIsImJnIiwiY29sb3IiLCJib3JkZXIiLCJsYWJlbCIsImFwcHJvdmVkIiwic3VjY2Vzc2Z1bCIsImNvbXBsZXRlZCIsInZlcmlmaWVkIiwicHJvY2Vzc2luZyIsImZhaWxlZCIsImRlY2xpbmVkIiwidW5yZWFkIiwicmVhZCIsIlNFQ1RJT05fTEFCRUxTIiwiZGVwb3NpdHMiLCJ3aXRoZHJhd2FscyIsImxvYW5zIiwidHJhbnNhY3Rpb25zIiwibm90aWZpY2F0aW9ucyIsImZvcm1hdEN1cnJlbmN5IiwidmFsIiwibnVtIiwiTnVtYmVyIiwiaXNGaW5pdGUiLCJ0b0xvY2FsZVN0cmluZyIsIm1pbmltdW1GcmFjdGlvbkRpZ2l0cyIsIm1heGltdW1GcmFjdGlvbkRpZ2l0cyIsImZvcm1hdFNob3J0RGF0ZSIsImR0IiwiRGF0ZSIsImlzTmFOIiwiZ2V0VGltZSIsInRvTG9jYWxlRGF0ZVN0cmluZyIsIm1vbnRoIiwiZGF5IiwieWVhciIsInJlbW92ZVN1YlByb3BlcnR5IiwicmVjb3JkIiwic3ViUHJvcGVydHlQYXRoIiwicG9wdWxhdGVkIiwicG9wdWxhdGVkS2V5TWFwIiwiT2JqZWN0Iiwia2V5cyIsInJlZHVjZSIsIm1lbW8iLCJrZXkiLCJuZXdQb3B1bGF0ZWRLZXlNYXAiLCJmbGF0IiwicmVtb3ZlUGF0aCIsIm5ld1BvcHVsYXRlZCIsImVudHJpZXMiLCJuZXdLZXkiLCJvbGRLZXkiLCJTdHJpbmciLCJfb2JqZWN0U3ByZWFkIiwicGFyYW1zIiwiZ2V0Tm9ybWFsaXplZFN0YXR1cyIsIml0ZW0iLCJwYXRoIiwicmF3Iiwic3RhdHVzIiwidHJpbSIsInRvTG93ZXJDYXNlIiwiaW5jbHVkZXMiLCJidWlsZEl0ZW1TdW1tYXJ5IiwicHJpbWFyeSIsInNlY29uZGFyeSIsImFtb3VudFRleHQiLCJzdGF0dXNLZXkiLCJkYXRlVGV4dCIsImRhdGUiLCJ0aXRsZSIsImRlc2NyaXB0aW9uIiwic2xpY2UiLCJmaWx0ZXIiLCJCb29sZWFuIiwiam9pbiIsInJlZiIsInJlZmVyZW5jZSIsInVuaXF1ZV9pZCIsImFtb3VudCIsInVuZGVmaW5lZCIsIm1ldGhvZCIsImJhbmtOYW1lIiwiZGVzdGluYXRpb24iLCJsb2FuVHlwZSIsImR1cmF0aW9uTW9udGhzIiwidHlwZUxhYmVsIiwidHlwZSIsInRvVXBwZXJDYXNlIiwiY2hhbm5lbExhYmVsIiwiY2hhbm5lbCIsImNhdGVnb3J5IiwiaXNJbmZsb3ciLCJzaWduZWRBbW91bnQiLCJDb2xsYXBzaWJsZUFycmF5IiwicHJvcHMiLCJwcm9wZXJ0eSIsInJlc291cmNlIiwib25DaGFuZ2UiLCJ3aGVyZSIsImlzU2hvdyIsInByb3BlcnR5UGF0aCIsInNlY3Rpb25UaXRsZSIsImVycm9yIiwiZXJyb3JzIiwiaXRlbXMiLCJ1c2VNZW1vIiwiZ2V0IiwiQXJyYXkiLCJpc0FycmF5IiwidXNlU3RhdGUiLCJzZWN0aW9uT3BlbiIsInNldFNlY3Rpb25PcGVuIiwiZXhwYW5kZWRJdGVtcyIsInNldEV4cGFuZGVkSXRlbXMiLCJzdW1tYXJ5U3RhdHMiLCJwb3NpdGl2ZSIsIm5lZ2F0aXZlIiwidG90YWwiLCJmb3JFYWNoIiwidG9nZ2xlSXRlbSIsInVzZUNhbGxiYWNrIiwiaWR4IiwicHJldiIsImV4cGFuZEFsbCIsImUiLCJzdG9wUHJvcGFnYXRpb24iLCJuZXh0IiwiXyIsImNvbGxhcHNlQWxsIiwiYWRkTmV3IiwicHJldmVudERlZmF1bHQiLCJuZXdJbmRleCIsImxlbmd0aCIsImRlZmF1bHRJdGVtIiwic3ViUHJvcGVydGllcyIsIm5ld0l0ZW1zIiwicmVtb3ZlSXRlbSIsInN1YlBhdGgiLCJuZXdSZWNvcmQiLCJwaWxsU3R5bGUiLCJkaXNwbGF5IiwiYWxpZ25JdGVtcyIsInBhZGRpbmciLCJib3JkZXJSYWRpdXMiLCJmb250U2l6ZSIsImZvbnRXZWlnaHQiLCJsZXR0ZXJTcGFjaW5nIiwiYmFja2dyb3VuZENvbG9yIiwid2hpdGVTcGFjZSIsIlJlYWN0IiwiRm9ybUdyb3VwIiwiQm94Iiwib3ZlcmZsb3ciLCJtYXJnaW5Ub3AiLCJtYXJnaW5Cb3R0b20iLCJmbGV4V3JhcCIsImp1c3RpZnlDb250ZW50IiwiZ2FwIiwiY3Vyc29yIiwidXNlclNlbGVjdCIsImJvcmRlckJvdHRvbSIsIndpZHRoIiwiaGVpZ2h0IiwiTGFiZWwiLCJtYXJnaW4iLCJmb250RmFtaWx5IiwiQnV0dG9uIiwiSWNvbiIsInRleHRBbGlnbiIsIm1hcCIsImkiLCJpc0l0ZW1PcGVuIiwic3VtbWFyeSIsImJhZGdlIiwiaXRlbVByb3BlcnR5IiwiY29tcG9uZW50cyIsIm1pbldpZHRoIiwic3RhcnRzV2l0aCIsIkJhc2VQcm9wZXJ0eUNvbXBvbmVudCIsIkZvcm1NZXNzYWdlIiwibWVzc2FnZSIsIkFkbWluQnJvIiwiVXNlckNvbXBvbmVudHMiLCJDb21wb25lbnQxIl0sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0VBV0EsSUFBTUEsYUFBYSxHQUFHO0VBQ3BCQyxFQUFBQSxPQUFPLEVBQUU7RUFBRUMsSUFBQUEsRUFBRSxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsS0FBSyxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsTUFBTSxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsS0FBSyxFQUFFLFNBQUE7S0FBVztFQUNqRkMsRUFBQUEsUUFBUSxFQUFFO0VBQUVKLElBQUFBLEVBQUUsRUFBRSxTQUFTO0VBQUVDLElBQUFBLEtBQUssRUFBRSxTQUFTO0VBQUVDLElBQUFBLE1BQU0sRUFBRSxTQUFTO0VBQUVDLElBQUFBLEtBQUssRUFBRSxVQUFBO0tBQVk7RUFDbkZFLEVBQUFBLFVBQVUsRUFBRTtFQUFFTCxJQUFBQSxFQUFFLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxLQUFLLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxNQUFNLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxLQUFLLEVBQUUsWUFBQTtLQUFjO0VBQ3ZGRyxFQUFBQSxTQUFTLEVBQUU7RUFBRU4sSUFBQUEsRUFBRSxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsS0FBSyxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsTUFBTSxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsS0FBSyxFQUFFLFlBQUE7S0FBYztFQUN0RkksRUFBQUEsUUFBUSxFQUFFO0VBQUVQLElBQUFBLEVBQUUsRUFBRSxTQUFTO0VBQUVDLElBQUFBLEtBQUssRUFBRSxTQUFTO0VBQUVDLElBQUFBLE1BQU0sRUFBRSxTQUFTO0VBQUVDLElBQUFBLEtBQUssRUFBRSxVQUFBO0tBQVk7RUFDbkZLLEVBQUFBLFVBQVUsRUFBRTtFQUFFUixJQUFBQSxFQUFFLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxLQUFLLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxNQUFNLEVBQUUsU0FBUztFQUFFQyxJQUFBQSxLQUFLLEVBQUUsU0FBQTtLQUFXO0VBQ3BGTSxFQUFBQSxNQUFNLEVBQUU7RUFBRVQsSUFBQUEsRUFBRSxFQUFFLFNBQVM7RUFBRUMsSUFBQUEsS0FBSyxFQUFFLFNBQVM7RUFBRUMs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
