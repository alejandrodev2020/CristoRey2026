import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import PatientRecordPdf from '../src/app/modules/doctor/components/PatientRecordPdf';
import {authSessionEvents} from '../src/app/modules/auth/services/AuthSessionEvents';

const mockFetch = jest.fn();
jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    fs: {dirs: {CacheDir: '/cache'}, writeFile: jest.fn(async () => {})},
    config: jest.fn(() => ({fetch: mockFetch})),
    ios: {previewDocument: jest.fn()},
    android: {actionViewIntent: jest.fn(async () => {})},
  },
}));
jest.mock('react-native-share', () => ({__esModule: true, default: {open: jest.fn(async () => {})}}));
jest.mock('../src/app/shared/services/sessionHttp', () => ({sessionHttp: {}}));
jest.mock('../src/app/modules/auth/services/TokenStorage', () => ({tokenStorage: {get: async () => 'token'}}));
jest.mock('../src/app/modules/auth/services/AuthSessionEvents', () => ({authSessionEvents: {unauthorized: jest.fn()}}));
jest.mock('../src/app/shared/components/app-alert/AppAlert', () => ({Alert: {alert: jest.fn()}}));
jest.mock('../src/app/shared/icons', () => ({IconFileTypePdf: 'Icon', IconShare: 'Icon'}));

const {Alert} = jest.requireMock('../src/app/shared/components/app-alert/AppAlert');
const PATH = '/cache/expediente-clinico.pdf';

async function press(label: string) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<PatientRecordPdf patientId={7} />);
  });
  await act(async () => {
    await tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').props.onPress();
  });
}

beforeEach(() => jest.clearAllMocks());

test('downloads the authorized PDF and shares it', async () => {
  mockFetch.mockResolvedValue({info: () => ({status: 200}), base64: () => 'JVBERi0='});
  await press('Compartir');
  expect(mockFetch.mock.calls[0][1]).toContain('api/doctor/clinical-records/patient/7/pdf');
  expect(mockFetch.mock.calls[0][2]).toEqual({Authorization: 'Bearer token'});
  expect(ReactNativeBlobUtil.fs.writeFile).toHaveBeenCalledWith(PATH, 'JVBERi0=', 'base64');
  expect(Share.open).toHaveBeenCalledWith(expect.objectContaining({url: `file://${PATH}`, type: 'application/pdf'}));
  expect(Alert.alert).not.toHaveBeenCalled();
});

test('opens the PDF in the phone viewer', async () => {
  mockFetch.mockResolvedValue({info: () => ({status: 200}), base64: () => 'JVBERi0='});
  await press('Ver PDF');
  expect(ReactNativeBlobUtil.ios.previewDocument).toHaveBeenCalledWith(PATH);
});

test('an error response is never saved or opened, and an expired session is reported', async () => {
  mockFetch.mockResolvedValue({info: () => ({status: 401})});
  await press('Ver PDF');
  expect(ReactNativeBlobUtil.fs.writeFile).not.toHaveBeenCalled();
  expect(ReactNativeBlobUtil.ios.previewDocument).not.toHaveBeenCalled();
  expect(authSessionEvents.unauthorized).toHaveBeenCalled();
  expect(Alert.alert).toHaveBeenCalled();
});
