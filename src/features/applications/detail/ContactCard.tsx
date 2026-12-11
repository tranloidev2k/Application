import { Mail } from 'lucide-react'
import { Application } from '../../../types'
import { InlineEdit } from '../../../components/ui/InlineEdit'
import { contactEmailError } from '../form/applicationDraft'
import type { FieldEditor } from './fieldEditor'

/** Who to talk to: name and email, each edited in place. A saved email also gets a 'Gửi email' link. */
export function ContactCard({ application, onEdit }: { application: Application; onEdit: FieldEditor }) {
  const { contactName, contactEmail } = application
  return <section className="panel contact-card">
    <h3>Liên hệ</h3>
    <dl className="contact-fields">
      <div><dt>Người liên hệ</dt><dd><InlineEdit label="Người liên hệ" value={contactName} placeholder="Tên nhà tuyển dụng" maxLength={120} onSave={value => onEdit('contactName', 'Người liên hệ', value)} /></dd></div>
      <div><dt>Email</dt><dd><InlineEdit label="Email liên hệ" type="email" value={contactEmail} placeholder="ten@congty.com" maxLength={160} validate={contactEmailError} onSave={value => onEdit('contactEmail', 'Email liên hệ', value)} /></dd></div>
    </dl>
    {contactEmail && <a className="contact-mail" href={`mailto:${contactEmail}`}><Mail size={15} aria-hidden="true" />Gửi email</a>}
  </section>
}
