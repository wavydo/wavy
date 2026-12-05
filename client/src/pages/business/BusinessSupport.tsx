import { useState } from 'react';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';

export default function BusinessSupport() {
  const [, setLocation] = useLocation();
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  const faqCategories = [
    {
      title: 'Primeros Pasos',
      items: [
        { q: '¿Cómo creo mi primer perk?', a: 'Ve a Perks & Discounts y haz clic en "Create New Perk". Completa los campos y guarda.' },
        { q: '¿Cómo funcionan los eventos?', a: 'Los eventos te permiten crear experiencias para tus clientes. Crea uno desde la sección Events.' },
        { q: '¿Cómo veo mis clientes?', a: 'En la sección Dashboard puedes ver todos los clientes que han interactuado con tu negocio.' }
      ]
    },
    {
      title: 'Gestión de Perks',
      items: [
        { q: '¿Puedo editar un perk activo?', a: 'Sí, haz clic en el perk que quieras editar y modifica los campos. Los cambios se aplican inmediatamente.' },
        { q: '¿Cómo establezco fechas de expiración?', a: 'Al crear o editar un perk, usa los campos "Valid From" y "Valid Until" para establecer el período de vigencia.' },
        { q: '¿Cuántos perks puedo tener activos?', a: 'No hay límite. Puedes tener todos los perks activos que necesites.' }
      ]
    },
    {
      title: 'Analytics y Datos',
      items: [
        { q: '¿Cuándo aparecen los datos?', a: 'Los datos aparecen en tiempo real una vez que los clientes comiencen a usar tus perks y eventos.' },
        { q: '¿Cómo interpreto el crecimiento?', a: 'El porcentaje de crecimiento compara el mes actual con el anterior.' },
        { q: '¿Puedo exportar mis datos?', a: 'Esta función estará disponible próximamente.' }
      ]
    },
    {
      title: 'Configuración',
      items: [
        { q: '¿Cómo cambio mi logo?', a: 'Ve a Configuración y sube una imagen desde tu computadora en la sección "Logo del Negocio".' },
        { q: '¿Puedo cambiar la categoría?', a: 'Sí, en Configuración puedes seleccionar tu categoría de negocio.' },
        { q: '¿Cómo actualizo mi información?', a: 'Todos los campos en Configuración son editables. Haz los cambios y haz clic en "Guardar Cambios".' }
      ]
    }
  ];

  const toggleFaq = (id: string) => {
    setExpandedFaq(expandedFaq === id ? null : id);
  };

  return (
    <BusinessLayout activeSection="support">
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .support-wrapper {
          width: 100%;
          max-width: none;
        }

        .editorial-header {
          display: flex;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 40px;
          padding-bottom: 32px;
          border-bottom: 1px solid var(--border);
          animation: slideIn 0.3s ease;
        }

        .section-number {
          font-size: 14px;
          font-weight: 600;
          color: #cbd5e1;
          min-width: 32px;
          padding-top: 4px;
        }

        .header-content {
          flex: 1;
        }

        .section-title {
          font-size: 32px;
          font-weight: 300;
          color: var(--ink);
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .section-description {
          font-size: 15px;
          color: var(--muted);
          line-height: 1.6;
        }

        /* Quick Help Grid */
        .quick-help-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 48px;
          max-width: 100%;
        }

        .quick-help-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 24px;
          transition: all 200ms ease;
          cursor: pointer;
          animation: fadeIn 0.4s ease;
          animation-fill-mode: both;
        }

        .quick-help-card:nth-child(1) { animation-delay: 0.05s; }
        .quick-help-card:nth-child(2) { animation-delay: 0.1s; }
        .quick-help-card:nth-child(3) { animation-delay: 0.15s; }
        .quick-help-card:nth-child(4) { animation-delay: 0.2s; }

        .quick-help-card:hover {
          border-color: rgba(15, 23, 42, 0.16);
          transform: translateY(-4px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.08);
        }

        .quick-help-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          background: rgba(14, 17, 22, 0.04);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }

        .quick-help-icon svg {
          width: 20px;
          height: 20px;
          stroke: var(--ink);
        }

        .quick-help-title {
          font-size: 16px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 4px;
        }

        .quick-help-description {
          font-size: 13px;
          color: var(--muted);
        }

        .quick-help-link {
          display: inline-block;
          margin-top: 12px;
          font-size: 13px;
          font-weight: 600;
          color: var(--ink);
          text-decoration: none;
          transition: all 180ms ease;
        }

        .quick-help-link:hover {
          color: #0ea5e9;
          transform: translateX(4px);
        }

        /* FAQ Section */
        .faq-section {
          width: 100%;
          max-width: 100%;
        }

        .faq-category {
          margin-bottom: 56px;
          animation: fadeIn 0.5s ease;
          animation-fill-mode: both;
        }

        .faq-category:nth-child(1) { animation-delay: 0.3s; }
        .faq-category:nth-child(2) { animation-delay: 0.4s; }
        .faq-category:nth-child(3) { animation-delay: 0.5s; }
        .faq-category:nth-child(4) { animation-delay: 0.6s; }

        .faq-category:last-child {
          margin-bottom: 80px;
        }

        .faq-category-title {
          font-size: 20px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 24px;
          padding-left: 4px;
        }

        .faq-item {
          margin-bottom: 12px;
        }

        .faq-question {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 12px;
          cursor: pointer;
          transition: all 180ms ease;
        }

        .faq-question:hover {
          border-color: rgba(15, 23, 42, 0.16);
          background: rgba(14, 17, 22, 0.02);
          transform: translateX(6px);
        }

        .faq-question-text {
          font-size: 15px;
          font-weight: 500;
          color: var(--ink);
          flex: 1;
          line-height: 1.5;
        }

        .faq-icon {
          width: 20px;
          height: 20px;
          transition: transform 200ms ease;
          flex-shrink: 0;
          margin-left: 16px;
        }

        .faq-icon.open {
          transform: rotate(180deg);
        }

        .faq-answer {
          padding: 24px 24px 20px;
          background: rgba(14, 17, 22, 0.02);
          border: 1px solid var(--border);
          border-top: none;
          border-radius: 0 0 12px 12px;
          margin-top: -8px;
          animation: fadeIn 200ms ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .faq-answer-text {
          font-size: 14px;
          color: var(--muted);
          line-height: 1.7;
        }

        @media (max-width: 768px) {
          .editorial-header {
            flex-direction: column;
            gap: 12px;
          }

          .quick-help-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="support-wrapper">
        {/* Editorial Header */}
        <div className="editorial-header">
          <span className="section-number">07</span>
          <div className="header-content">
            <h1 className="section-title">Centro de Ayuda</h1>
            <p className="section-description">
              Soporte, documentación y recursos para tu negocio
            </p>
          </div>
        </div>

        {/* Quick Help Grid */}
        <div className="quick-help-grid">
          <div className="quick-help-card">
            <div className="quick-help-icon">
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </div>
            <h3 className="quick-help-title">Teléfono</h3>
            <p className="quick-help-description">+1 (809) 555-0100</p>
            <a href="tel:+18095550100" className="quick-help-link">Llamar ahora</a>
          </div>

          <div className="quick-help-card">
            <div className="quick-help-icon">
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </div>
            <h3 className="quick-help-title">Correo Electrónico</h3>
            <p className="quick-help-description">support@wavy.do</p>
            <a href="mailto:support@wavy.do" className="quick-help-link">Enviar email</a>
          </div>

          <div 
            className="quick-help-card"
            onClick={() => setLocation('/business/chat')}
            style={{ cursor: 'pointer' }}
          >
            <div className="quick-help-icon">
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <h3 className="quick-help-title">Chat en Vivo</h3>
            <p className="quick-help-description">Respuesta inmediata</p>
            <span className="quick-help-link">Iniciar chat</span>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="faq-section">
          {faqCategories.map((category, categoryIndex) => (
            <div key={categoryIndex} className="faq-category">
              <h3 className="faq-category-title">{category.title}</h3>
              {category.items.map((item, itemIndex) => {
                const faqId = `faq-${categoryIndex}-${itemIndex}`;
                const isExpanded = expandedFaq === faqId;
                
                return (
                  <div key={itemIndex} className="faq-item">
                    <div 
                      className="faq-question"
                      onClick={() => toggleFaq(faqId)}
                    >
                      <span className="faq-question-text">{item.q}</span>
                      <svg 
                        className={`faq-icon ${isExpanded ? 'open' : ''}`}
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke="#64748b" 
                        strokeWidth="2"
                      >
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </div>
                    {isExpanded && (
                      <div className="faq-answer">
                        <p className="faq-answer-text">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </BusinessLayout>
  );
}
