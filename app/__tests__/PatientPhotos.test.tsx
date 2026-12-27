import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {launchImageLibrary} from 'react-native-image-picker';
import PatientPhotos from '../src/app/modules/doctor/components/PatientPhotos';
import {sessionHttp} from '../src/app/shared/services/sessionHttp';

jest.mock('react-native-image-picker', () => ({launchCamera: jest.fn(), launchImageLibrary: jest.fn()}));
jest.mock('../src/app/shared/services/sessionHttp', () => ({
  sessionHttp: {get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn()},
}));
jest.mock('../src/app/modules/auth/services/TokenStorage', () => ({tokenStorage: {get: async () => 'token'}}));
jest.mock('../src/app/shared/components/app-alert/AppAlert', () => ({Alert: {alert: jest.fn()}}));
jest.mock('../src/app/shared/icons', () => ({IconCamera: 'Icon', IconPhoto: 'Icon', IconTrash: 'Icon', IconX: 'Icon'}));
jest.mock('react-native-safe-area-context', () => ({SafeAreaView: 'SafeAreaView'}));

const http = sessionHttp as jest.Mocked<typeof sessionHttp>;
const {Alert} = jest.requireMock('../src/app/shared/components/app-alert/AppAlert');
const CLOUD = 'https://res.cloudinary.com/x/image/upload/v1/CRISTOREY2026/doctor-1/paciente-7/a.jpg';
const file = (id: number, extra = {}) => ({
  id, patientClinicalRecordId: 5, clinicalHistoryId: 9, fileName: 'a.jpg', contentType: 'image/jpeg',
  url: CLOUD, createdAt: '2026-12-27T12:00:00Z', ...extra,
});
const reply = (data: unknown) => Promise.resolve({data} as any);
const text = (tree: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());
const images = (tree: ReactTestRenderer.ReactTestRenderer) => tree.root.findAll(n => (n.type as any) === 'Image');
const press = (tree: ReactTestRenderer.ReactTestRenderer, label: string) =>
  act(async () => {
    await tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').props.onPress();
  });

async function render(props = {}) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<PatientPhotos patientId={7} clinicalHistoryId={9} {...props} />);
  });
  return tree;
}

beforeEach(() => jest.resetAllMocks());

test('lists only images, using a Cloudinary thumbnail or the authorized download', async () => {
  http.get.mockReturnValueOnce(reply([{id: 5}]));
  http.get.mockReturnValueOnce(reply([file(1), file(2, {url: null}), file(3, {contentType: 'application/pdf', url: null})]));
  const tree = await render();
  expect(http.get.mock.calls[1][0]).toContain('/5/files?limit=100&clinicalHistoryId=9');
  const sources = images(tree).map(i => i.props.source);
  expect(sources).toHaveLength(2);
  expect(sources[0].uri).toContain('/image/upload/c_fill,w_300,h_300,q_auto,f_auto/v1/');
  expect(sources[1]).toMatchObject({headers: {Authorization: 'Bearer token'}});
  expect(sources[1].uri).toContain('/5/files/2/download');
});

test('uploads the chosen photo linked to the appointment and shows it', async () => {
  http.get.mockReturnValueOnce(reply([]));
  (launchImageLibrary as jest.Mock).mockResolvedValue({assets: [{uri: 'file:///a.jpg', fileName: 'a.jpg', type: 'image/jpeg'}]});
  http.post.mockReturnValueOnce(reply({id: 5})).mockReturnValueOnce(reply(file(1)));
  const tree = await render();
  await press(tree, 'Galería');
  expect(http.post.mock.calls[0][1]).toEqual({patientId: 7});
  const [url, form, config] = http.post.mock.calls[1];
  expect(url).toContain('api/doctor/clinical-records/5/files');
  expect(form).toBeInstanceOf(FormData);
  expect(config?.headers).toMatchObject({Authorization: 'Bearer token', 'Content-Type': 'multipart/form-data'});
  expect(images(tree)).toHaveLength(1);
});

test('keeps the photos already uploaded when a later one fails', async () => {
  http.get.mockReturnValueOnce(reply([]));
  (launchImageLibrary as jest.Mock).mockResolvedValue({assets: [{uri: 'file:///a.jpg'}, {uri: 'file:///b.jpg'}]});
  http.post.mockReturnValueOnce(reply({id: 5})).mockReturnValueOnce(reply(file(1))).mockRejectedValueOnce(new Error('x'));
  const tree = await render();
  await press(tree, 'Galería');
  expect(images(tree)).toHaveLength(1);
  expect(Alert.alert).toHaveBeenCalledWith('No se pudo subir la foto', 'x', undefined, {variant: 'danger'});
});

test('cancelling the picker sends nothing; read-only hides the buttons', async () => {
  http.get.mockReturnValue(reply([]));
  (launchImageLibrary as jest.Mock).mockResolvedValue({didCancel: true});
  const tree = await render();
  await press(tree, 'Galería');
  expect(http.post).not.toHaveBeenCalled();
  expect(text(await render({editable: false}))).not.toContain('Tomar foto');
});

test('offers a retry when the photos cannot be loaded', async () => {
  http.get.mockRejectedValueOnce(new Error('offline'));
  expect(text(await render())).toContain('Toca para reintentar');
});
