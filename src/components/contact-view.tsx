"use client";

import { useState } from "react";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { copy, MNN_EMAIL, MNN_OFFICE, MNN_PHONE_DISPLAY } from "@/lib/i18n";
import { MNN_WHATSAPP, whatsappGeneralUrl } from "@/lib/product";
import { BackHomeButton } from "./back-home-button";
import { useLang } from "./language-provider";
import { Reveal } from "./reveal";

export function ContactView() {
  const { lang } = useLang();
  const t = copy[lang].contact;
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [inquiryType, setInquiryType] = useState<string>(t.types[0]);
  const [productName, setProductName] = useState("");
  const [qty, setQty] = useState("");
  const [message, setMessage] = useState("");

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const lines =
      lang === "en"
        ? [
            "Hello PT Mitra Niaga Nusantara,",
            `Inquiry Type: ${inquiryType}`,
            `Name: ${name || "-"}`,
            `Company / Institution: ${company || "-"}`,
            productName ? `Product / Category: ${productName}` : "",
            qty ? `Estimated Quantity: ${qty}` : "",
            `Details: ${message || "-"}`,
          ]
        : [
            "Halo PT Mitra Niaga Nusantara,",
            `Jenis Kebutuhan: ${inquiryType}`,
            `Nama: ${name || "-"}`,
            `Perusahaan / Instansi / UMKM: ${company || "-"}`,
            productName ? `Produk / Kategori: ${productName}` : "",
            qty ? `Estimasi Kuantitas: ${qty}` : "",
            `Detail: ${message || "-"}`,
          ];
    window.open(whatsappGeneralUrl(lines.filter(Boolean).join("\n")), "_blank", "noopener,noreferrer");
  }

  return (
    <main id="main">
      <section className="subpage-hero">

        <div className="container subpage-hero-inner">
          <div>
            <BackHomeButton />
            <span className="hero-kicker-line">{t.kicker}</span>
            <h1>
              {t.title1} <em>{t.title2}</em>
            </h1>
            <p className="lead">{t.subtitle}</p>
          </div>
        </div>
      </section>

      <section className="page-band container">
        <div className="contact-layout">
          <Reveal>
            <div className="contact-info-stack">
              <div className="contact-info-row">
                <span className="channel-icon">
                  <MessageCircle size={20} />
                </span>
                <div>
                  <small>{t.whatsappLabel}</small>
                  <h3>{MNN_PHONE_DISPLAY}</h3>
                </div>
              </div>
              <div className="contact-info-row">
                <span className="channel-icon">
                  <Mail size={20} />
                </span>
                <div>
                  <small>{t.emailLabel}</small>
                  <h3>{MNN_EMAIL}</h3>
                </div>
              </div>
              <div className="contact-info-row">
                <span className="channel-icon">
                  <MapPin size={20} />
                </span>
                <div>
                  <small>{t.locationLabel}</small>
                  <h3>{MNN_OFFICE[lang]}</h3>
                </div>
              </div>
              <div className="contact-info-row">
                <span className="channel-icon">
                  <Clock size={20} />
                </span>
                <div>
                  <small>{t.hoursLabel}</small>
                  <h3>{t.hoursValue}</h3>
                </div>
              </div>

              <a
                href={`https://wa.me/${MNN_WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-whatsapp"
              >
                <MessageCircle size={18} />
                {t.directWaBtn}
              </a>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <form className="contact-form-card" onSubmit={onSubmit}>
              <h2>{t.formTitle}</h2>
              <p>{t.formSubtitle}</p>

              <div className="form-row">
                <label className="field">
                  {t.fieldName} <span className="required">*</span>
                  <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
                </label>
                <label className="field">
                  {t.fieldCompany} <span className="required">*</span>
                  <input required value={company} onChange={(e) => setCompany(e.target.value)} maxLength={120} />
                </label>
              </div>

              <label className="field">
                {t.fieldType}
                <select value={inquiryType} onChange={(e) => setInquiryType(e.target.value)}>
                  {t.types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-row">
                <label className="field">
                  {t.fieldProduct}
                  <input value={productName} onChange={(e) => setProductName(e.target.value)} maxLength={120} />
                </label>
                <label className="field">
                  {t.fieldQty}
                  <input value={qty} onChange={(e) => setQty(e.target.value)} maxLength={80} />
                </label>
              </div>

              <label className="field">
                {t.fieldMessage} <span className="required">*</span>
                <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1200} />
              </label>

              <button type="submit" className="button button-primary" style={{ marginTop: 20, width: "100%" }}>
                <MessageCircle size={18} />
                {t.submitBtn}
              </button>
            </form>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
