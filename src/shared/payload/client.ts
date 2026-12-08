import { getPayload } from 'payload'
import config from '@payload-config'

/** Payload Local API: các repository truy cập dữ liệu qua đây. */
export const getClient = () => getPayload({ config })
