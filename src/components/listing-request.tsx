'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { privacyNoticeUrl } from '../features/catalog/legal-documents.mjs';
import { Check, Plus, Send, Store, X } from 'lucide-react';
import { publicHttp, usesPublicApi } from '../services/http';
import { useTranslation } from 'react-i18next';

type ListingRequestButtonProps = {
  variant?: 'nav' | 'footer' | 'floating';
};

export function ListingRequestButton({ variant = 'nav' }: ListingRequestButtonProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [receipt, setReceipt] = useState('');
  const sendingRef = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  function close() {
    if (sendingRef.current) return;
    setFailed(false);
    setReceipt('');
    setOpen(false);
    setSubmitted(false);
  }

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !sendingRef.current) {
        setFailed(false);
        setReceipt('');
        setOpen(false);
        setSubmitted(false);
      }
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) return;
    if (!usesPublicApi) {
      setSubmitted(true);
      return;
    }
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    sendingRef.current = true;
    setSending(true);
    setFailed(false);
    try {
      const { data } = await publicHttp.post<{ id: string }>('/requests', {
        ...fields,
        website: fields.website || undefined,
        instagram: fields.instagram || undefined,
        ovenSerialNumber: fields.ovenSerialNumber || undefined,
        serviceAccepted: fields.serviceAccepted === 'on',
        publicationAuthorized: fields.publicationAuthorized === 'on',
        consentLanguage: i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'it',
      });
      setReceipt(data.id);
      setSubmitted(true);
    } catch {
      setFailed(true);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`listing-request-${variant}`}
        aria-label={t('listingRequestCta')}
        title={variant === 'floating' ? t('listingRequestCta') : undefined}
        onClick={() => setOpen(true)}
      >
        {variant === 'floating' ? (
          <Store size={24} aria-hidden="true" />
        ) : (
          <>
            <Plus size={variant === 'footer' ? 17 : 14} aria-hidden="true" />
            {t('listingRequestCta')}
          </>
        )}
      </button>

      {open && (
        <div
          className="listing-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            className="listing-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="listing-request-title"
          >
            <button
              ref={closeButtonRef}
              type="button"
              className="listing-modal-close"
              aria-label={t('close')}
              onClick={close}
            >
              <X size={20} />
            </button>

            {submitted ? (
              <div className="listing-success" role="status">
                <span className="listing-success-icon">
                  <Check size={24} aria-hidden="true" />
                </span>
                <span className="eyebrow brand-tag">#RoadToSmartBaking</span>
                <h2>{t('listingRequestThanksTitle')}</h2>
                <p>
                  {receipt ? t('listingReceived', { id: receipt }) : t('listingRequestThanksBody')}
                </p>
                <button type="button" className="button primary" onClick={close}>
                  {t('close')}
                </button>
              </div>
            ) : (
              <>
                <div className="listing-modal-intro">
                  <span className="eyebrow brand-tag">#RoadToSmartBaking</span>
                  <h2 id="listing-request-title">{t('listingRequestTitle')}</h2>
                  <p>{t('listingRequestIntro')}</p>
                </div>

                <form className="listing-form" onSubmit={submit}>
                  <div className="listing-form-grid">
                    <label>
                      <span>{t('listingBusinessName')}</span>
                      <input name="businessName" autoComplete="organization" required />
                    </label>
                    <label>
                      <span>{t('listingCategory')}</span>
                      <select name="category" defaultValue="" required>
                        <option value="" disabled>
                          {t('listingChoose')}
                        </option>
                        <option value="pizza">{t('pizza')}</option>
                        <option value="restaurant">{t('restaurant')}</option>
                        <option value="qsr">{t('qsr')}</option>
                        <option value="bakery">{t('bakery')}</option>
                        <option value="hotel">{t('hotel')}</option>
                      </select>
                    </label>
                    <label>
                      <span>{t('listingCity')}</span>
                      <input name="city" autoComplete="address-level2" required />
                    </label>
                    <label>
                      <span>{t('listingCountry')}</span>
                      <input name="country" autoComplete="country-name" required />
                    </label>
                  </div>

                  <label>
                    <span>{t('listingAddress')}</span>
                    <input name="address" autoComplete="street-address" required />
                  </label>

                  <div className="listing-form-grid">
                    <label>
                      <span>{t('listingOven')}</span>
                      <select name="oven" defaultValue="" required>
                        <option value="" disabled>
                          {t('listingChoose')}
                        </option>
                        <option value="neapolis">Neapolis</option>
                        <option value="serieS">serieS</option>
                        <option value="serieP">serieP</option>
                        <option value="serieT">serieT</option>
                        <option value="serieX">serieX</option>
                        <option value="ideck">iDeck</option>
                        <option value="link">Link</option>
                        <option value="other">{t('listingOther')}</option>
                        <option value="unknown">{t('listingUnknown')}</option>
                      </select>
                    </label>
                    <label>
                      <span>{t('listingOvenSerial')}</span>
                      <input name="ovenSerialNumber" maxLength={120} />
                    </label>
                    <label>
                      <span>{t('listingWebsite')}</span>
                      <input name="website" type="url" inputMode="url" placeholder="https://" />
                    </label>
                    <label>
                      <span>{t('listingInstagram')}</span>
                      <input
                        name="instagram"
                        type="url"
                        inputMode="url"
                        placeholder="https://instagram.com/"
                      />
                    </label>
                    <label>
                      <span>{t('listingContactName')}</span>
                      <input name="contactName" autoComplete="name" required />
                    </label>
                    <label>
                      <span>{t('listingContactEmail')}</span>
                      <input name="email" type="email" autoComplete="email" required />
                    </label>
                  </div>

                  <label>
                    <span>{t('listingNotes')}</span>
                    <small>{t('socialGuidance')}</small>
                    <textarea name="notes" rows={3} />
                  </label>

                  <div className="listing-consents">
                    <p>
                      {t('listingPrivacyAcknowledgement')}{' '}
                      <a
                        href={privacyNoticeUrl(
                          i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'it',
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        type="application/pdf"
                      >
                        {t('listingPrivacyDocument')}
                      </a>
                    </p>
                    <label className="listing-consent">
                      <input type="checkbox" name="serviceAccepted" required />
                      <span>
                        <strong>{t('listingServiceConsentTitle')}</strong>
                        <span>{t('listingServiceConsentBody')}</span>
                      </span>
                    </label>
                    <label className="listing-consent">
                      <input type="checkbox" name="publicationAuthorized" required />
                      <span>
                        <strong>{t('listingPublicationConsentTitle')}</strong>
                        <span>{t('listingPublicationConsentBody')}</span>
                      </span>
                    </label>
                  </div>

                  <div className="listing-form-footer">
                    <p>{t(usesPublicApi ? 'listingLiveNote' : 'listingPreviewNote')}</p>
                    {failed && <p role="alert">{t('listingSendError')}</p>}
                    <button type="submit" className="button primary" disabled={sending}>
                      <Send size={16} aria-hidden="true" />
                      {t(sending ? 'loadingContent' : 'listingSubmit')}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
