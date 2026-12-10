// @ts-nocheck
import { useEffect, useState, useRef, Fragment } from 'react';
import { Search, Clock, CheckCircle, XCircle, MapPin, User, Calendar, ChevronRight } from 'lucide-react';
import TahlilIcon from '@/components/icons/TahlilIcon';
import { formatRM } from '@/utils/helpers';
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { showError } from '@/components/ToastrNotification';
import { TahlilStatus } from '@/utils/enums';
import BackNavigation from '@/components/BackNavigation';
import JoinLiveButton from '@/components/jitsi/JoinLiveButton';
import { trpc } from '@/utils/trpc';
import { translate } from '@/utils/translations';
import PaymentReceiptButton from '@/components/PaymentReceiptButton';
import { defaultTahlilStatus } from '@/utils/defaultformfields';
import { skipToken } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resolveFileUrl } from '@/utils';

const STATUS_CONFIG = {
  [TahlilStatus.PENDING]: {
    label: translate('Pending'),
    icon: Clock,
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
    text: 'text-amber-700 dark:text-amber-400',
    iconColor: 'text-amber-500 dark:text-amber-400',
    dot: 'bg-amber-400',
  },
  [TahlilStatus.ACCEPTED]: {
    label: translate('Accepted'),
    icon: CheckCircle,
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-700 dark:text-blue-400',
    iconColor: 'text-blue-500 dark:text-blue-400',
    dot: 'bg-blue-400',
  },
  [TahlilStatus.COMPLETED]: {
    label: translate('Completed'),
    icon: CheckCircle,
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    text: 'text-emerald-700 dark:text-emerald-400',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    dot: 'bg-emerald-400',
  },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status];
  if (!cfg) return <span className="px-3 py-1 text-xs rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">{status}</span>;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-sm font-semibold ${cfg.bg} ${cfg.border} ${cfg.text}`}>
      <Icon className={`w-4 h-4 ${cfg.iconColor}`} />
      {cfg.label}
    </span>
  );
}

export default function CheckTahlilStatus() {
  const [referenceId, setReferenceId] = useState("");
  const [searchKey, setSearchKey] = useState("");
  const [searching, setSearching] = useState(false);
  const [request, setRequest] = useState(defaultTahlilStatus);
  const [tahfizCenter, setTahfizCenter] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const autoSearched = useRef(false);

  // Auto-search when opened from a push notification (e.g. /CheckTahlilStatus?ref=THL-2024-0001)
  useEffect(() => {
    if (autoSearched.current) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      autoSearched.current = true;
      setReferenceId(ref);
      setSearching(true);
      setSearchKey(ref);
    }
  }, []);

  const { data: tahlilRequest, isLoading } = trpc.tahlilRequest.getByReferenceNo.useQuery(
    searchKey ? { referenceno: searchKey } : skipToken,
    { enabled: !!searchKey }
  );

  useEffect(() => {
    if (!searchKey) return;
    if (!isLoading) {
      setSearching(false);
      if (!tahlilRequest) {
        showError(translate('Request not found'));
        return;
      }
      setRequest({
        referenceno: tahlilRequest.referenceno ?? '',
        status: String(tahlilRequest.status ?? ''),
        liveurl: tahlilRequest.liveurl ?? '',
        requestorname: tahlilRequest.requestorname ?? '',
        createdat: tahlilRequest.createdat ?? '',
        deceasednames: tahlilRequest.deceasednames ?? [],
        selectedservices: tahlilRequest.selectedservices ?? [],
        photourls: tahlilRequest.photourls ?? [],
        serviceamount: tahlilRequest.serviceamount ?? null,
        platformfeeamount: tahlilRequest.platformfeeamount ?? null,
      });
      if (tahlilRequest.tahfizcenter) setTahfizCenter(tahlilRequest.tahfizcenter);
      setIsDialogOpen(true);
    }
  }, [tahlilRequest, isLoading, searchKey]);

  const handleSearch = () => {
    if (!referenceId.trim()) { showError(translate('Please enter Reference ID')); return; }
    setSearching(true);
    setSearchKey(referenceId.trim());
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setSearchKey("");
    setRequest(defaultTahlilStatus);
    setTahfizCenter(null);
  };

  return (
    <div className="min-h-screen pb-10 lg:min-h-0">
      <BackNavigation title={translate('Tahlil Status')} />

      <div className="max-w-2xl mx-auto px-2 pt-6 space-y-4 lg:max-w-6xl lg:px-0 lg:pt-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-6 lg:items-start">

        <div className="flex flex-col items-center text-center gap-2 pb-2 lg:col-start-1 lg:row-start-1 lg:row-span-3 lg:justify-center lg:rounded-3xl lg:bg-gradient-to-br lg:from-emerald-600 lg:via-emerald-600 lg:to-teal-600 lg:px-6 lg:py-12 xl:px-10 lg:shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mb-1 lg:w-20 lg:h-20 lg:bg-none lg:bg-white/15 lg:ring-1 lg:ring-white/30">
            <TahlilIcon className="w-8 h-8 text-white lg:w-10 lg:h-10" />
          </div>
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-200 lg:mt-2 lg:text-2xl lg:text-white lg:dark:text-white">
            {translate('Check Tahlil Application Status')}
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-[260px] leading-relaxed lg:max-w-sm lg:text-sm lg:text-white/80 lg:dark:text-white/80">
            {translate('Enter reference number to check your application status.')}
          </p>
          <div className="hidden lg:block mt-6 w-full max-w-sm rounded-2xl bg-white/10 ring-1 ring-white/20 px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/70 mb-3">
              {translate('Application Status')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {Object.values(STATUS_CONFIG).map((cfg, i, all) => (
                <Fragment key={cfg.label}>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 text-xs font-semibold text-white">
                    <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                  </span>
                  {i < all.length - 1 && <ChevronRight className="hidden xl:block w-3.5 h-3.5 text-white/60 shrink-0" />}
                </Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 space-y-3 lg:col-start-2 lg:row-start-1 lg:p-6 lg:space-y-4">
          <div className="px-4 py-3 -mx-4 -mt-4 mb-0 border-b border-slate-100 dark:border-slate-700 lg:px-6 lg:py-4 lg:-mx-6 lg:-mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">{translate('Application Search')}</p>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {translate('Transaction Reference No.')}
            </label>
            <Input
              placeholder={`${translate('Example')}: THL-2024-0001`}
              value={referenceId}
              onChange={e => setReferenceId(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition lg:h-12 lg:text-base"
            />
          </div>

          <Button
            onClick={handleSearch}
            disabled={searching}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 active:opacity-80 transition-all disabled:opacity-50 lg:hover:from-emerald-700 lg:hover:to-emerald-600"
          >
            <Search className="w-4 h-4" />
            {searching ? translate('Searching...') : translate('Search Status')}
          </Button>
        </div>

        <div className="flex gap-2.5 items-start px-4 py-3.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl lg:col-start-2 lg:row-start-2">
          <span className="text-base mt-0.5">💡</span>
          <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
            <span className="font-bold">{translate('Tip')}:</span> {translate('Your reference number can be found in the payment receipt sent to your email.')}
          </p>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
        <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[80vh] overflow-y-auto rounded-2xl p-0 border-0 shadow-2xl bg-white dark:bg-slate-900 lg:max-w-xl">

          <div className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-700 text-center">
            <DialogTitle className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              {translate('Application Status')}
            </DialogTitle>
            {request && (
              <div className="flex flex-col items-center gap-2.5">
                <span className="text-lg font-bold tracking-widest font-mono text-slate-800 dark:text-slate-200">
                  {request.referenceno}
                </span>
                <StatusBadge status={request.status} />
              </div>
            )}
          </div>

          {request && (
            <div className="px-5 py-4 space-y-5">

              {request.liveurl && (
                <div className="flex justify-center">
                  <JoinLiveButton room={request.liveurl} />
                </div>
              )}

              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
                {request.requestorname && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{translate('Requester')}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{request.requestorname}</span>
                  </div>
                )}
                {tahfizCenter && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{translate('Tahfiz Center')}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 text-right max-w-[55%]">{tahfizCenter.name}</span>
                  </div>
                )}
                {request.createdat && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{translate('Date')}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {new Date(request.createdat).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                )}
              </div>

              {request.deceasednames?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-1">{translate('Deceased Name')}</p>
                  <div className="space-y-1.5">
                    {request.deceasednames.map((name, i) => (
                      <div key={i} className="flex items-center gap-3 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-xl">
                        <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-bold text-emerald-600">{i + 1}</span>
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {request.selectedservices?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-1">{translate('Services')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {request.selectedservices.map((type, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {request.serviceamount != null && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-1">{translate('Amount')}</p>
                  <div className="flex items-center justify-between px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-xl">
                    <span className="text-sm text-slate-500 dark:text-slate-400">{translate('Service Amount')}</span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatRM(request.serviceamount)}</span>
                  </div>
                  {request.platformfeeamount != null && (
                    <div className="flex items-center justify-between px-3 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl">
                      <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{translate('Total Paid')}</span>
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{formatRM(Number(request.serviceamount) + Number(request.platformfeeamount))}</span>
                    </div>
                  )}
                </div>
              )}

              {request.photourls?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-1">
                    {translate('Tahlil Photos')}
                  </p>
                  <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                    {request.photourls.map((url, idx) => (
                      <img
                        key={`${url}-${idx}`}
                        src={resolveFileUrl(url, 'bucket-tahlil-request')}
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                        alt={`Tahlil ${idx + 1}`}
                        className="h-24 w-full rounded-lg object-cover border border-slate-100 dark:border-slate-700"
                      />
                    ))}
                  </div>
                </div>
              )}

              <PaymentReceiptButton orderNo={request.referenceno} />

              <Button
                onClick={handleClose}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm font-semibold active:opacity-70 transition-opacity lg:transition-colors lg:hover:bg-slate-100 lg:dark:hover:bg-slate-700 lg:dark:hover:text-slate-200"
              >
                {translate('Close')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
