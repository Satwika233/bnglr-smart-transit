require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/user');
const Route = require('./models/route');
const Bus = require('./models/bus');
const Notification = require('./models/notification');

const seedData = async () => {
    await connectDB();

    await User.deleteMany({});
    await Route.deleteMany({});
    await Bus.deleteMany({});
    await Notification.deleteMany({});

    const hashedAdminPass = await bcrypt.hash('admin123', 10);
    const hashedUserPass = await bcrypt.hash('123456', 10);

    await User.create([
        {
            name: 'BMTC Control Admin',
            email: 'admin@bnglr.in',
            password: hashedAdminPass,
            role: 'admin',
            phone: '080-22483777'
        },
        {
            name: 'Ananya Gowda',
            email: 'ananya@bnglr.in',
            password: hashedUserPass,
            role: 'passenger',
            phone: '+91 98450 55667',
            emergencyContact: { name: 'Raghav Gowda', phone: '+91 98450 99887' },
            accessibilityNeeds: { wheelchairRequired: false, highContrast: false, largeText: false },
            favoriteStops: ['Central Silk Board', 'Indiranagar', 'Majestic (KBS)']
        }
    ]);

    const createdRoutes = await Route.create([
        // =====================================================
        // ALL 5 NAMMA METRO LINES (WITH ALL STATIONS)
        // =====================================================
        {
            routeNumber: 'METRO-PURPLE',
            mode: 'METRO',
            source: 'Challaghatta',
            destination: 'Whitefield (Kadugodi)',
            distanceKm: 43.4,
            baseEstimatedMins: 76,
            trafficMultiplier: 1.0,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:00 AM', lastBus: '11:00 PM', frequencyMins: 5 },
            stops: [
                { name: 'Challaghatta', lat: 12.9056, lng: 77.4651, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Kengeri', lat: 12.9083, lng: 77.4765, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'Kengeri Bus Terminal', lat: 12.9147, lng: 77.4878, kmFromStart: 3.2, wheelchairAccessible: true },
                { name: 'Pattanagere', lat: 12.9242, lng: 77.4983, kmFromStart: 4.5, wheelchairAccessible: true },
                { name: 'Jnanabharathi', lat: 12.9355, lng: 77.5122, kmFromStart: 5.8, wheelchairAccessible: true },
                { name: 'Rajarajeshwari Nagar', lat: 12.9367, lng: 77.5197, kmFromStart: 7.2, wheelchairAccessible: true },
                { name: 'Nayandahalli', lat: 12.9417, lng: 77.5252, kmFromStart: 8.8, wheelchairAccessible: true },
                { name: 'Mysore Road', lat: 12.9467, lng: 77.5301, kmFromStart: 10.1, wheelchairAccessible: true },
                { name: 'Deepanjali Nagar', lat: 12.9522, lng: 77.5370, kmFromStart: 11.3, wheelchairAccessible: true },
                { name: 'Attiguppe', lat: 12.9619, lng: 77.5336, kmFromStart: 12.4, wheelchairAccessible: true },
                { name: 'Vijayanagar', lat: 12.9709, lng: 77.5374, kmFromStart: 13.5, wheelchairAccessible: true },
                { name: 'Hosahalli', lat: 12.9743, lng: 77.5455, kmFromStart: 14.6, wheelchairAccessible: true },
                { name: 'Magadi Road', lat: 12.9756, lng: 77.5553, kmFromStart: 15.8, wheelchairAccessible: true },
                { name: 'KSR City Railway Station', lat: 12.9760, lng: 77.5656, kmFromStart: 17.0, wheelchairAccessible: true },
                { name: 'Majestic (KBS)', lat: 12.9757, lng: 77.5728, kmFromStart: 18.0, wheelchairAccessible: true },
                { name: 'Central College (Sir MV)', lat: 12.9746, lng: 77.5844, kmFromStart: 19.0, wheelchairAccessible: true },
                { name: 'Vidhana Soudha', lat: 12.9795, lng: 77.5920, kmFromStart: 19.9, wheelchairAccessible: true },
                { name: 'Cubbon Park', lat: 12.9809, lng: 77.5975, kmFromStart: 20.7, wheelchairAccessible: true },
                { name: 'MG Road', lat: 12.9755, lng: 77.6066, kmFromStart: 21.8, wheelchairAccessible: true },
                { name: 'Trinity', lat: 12.9730, lng: 77.6170, kmFromStart: 23.0, wheelchairAccessible: true },
                { name: 'Halasuru', lat: 12.9765, lng: 77.6266, kmFromStart: 24.1, wheelchairAccessible: true },
                { name: 'Indiranagar', lat: 12.9784, lng: 77.6408, kmFromStart: 25.3, wheelchairAccessible: true },
                { name: 'Swami Vivekananda Road', lat: 12.9859, lng: 77.6449, kmFromStart: 26.5, wheelchairAccessible: true },
                { name: 'Baiyappanahalli', lat: 12.9907, lng: 77.6525, kmFromStart: 27.8, wheelchairAccessible: true },
                { name: 'Benniganahalli (Tin Factory)', lat: 12.9964, lng: 77.6683, kmFromStart: 29.2, wheelchairAccessible: true },
                { name: 'KR Puram Railway Station', lat: 13.0001, lng: 77.6955, kmFromStart: 30.8, wheelchairAccessible: true },
                { name: 'Singayyanapalya', lat: 12.9961, lng: 77.7077, kmFromStart: 32.5, wheelchairAccessible: true },
                { name: 'Garudacharpalya', lat: 12.9934, lng: 77.7160, kmFromStart: 34.0, wheelchairAccessible: true },
                { name: 'Hoodi', lat: 12.9888, lng: 77.7214, kmFromStart: 35.5, wheelchairAccessible: true },
                { name: 'Seetharampalya', lat: 12.9809, lng: 77.7224, kmFromStart: 37.0, wheelchairAccessible: true },
                { name: 'Kundalahalli', lat: 12.9776, lng: 77.7279, kmFromStart: 38.3, wheelchairAccessible: true },
                { name: 'Nallurhalli', lat: 12.9766, lng: 77.7347, kmFromStart: 39.6, wheelchairAccessible: true },
                { name: 'Sri Sathya Sai Hospital', lat: 12.9810, lng: 77.7393, kmFromStart: 40.7, wheelchairAccessible: true },
                { name: 'Pattandur Agrahara (ITPL)', lat: 12.9875, lng: 77.7418, kmFromStart: 41.5, wheelchairAccessible: true },
                { name: 'Kadugodi Tree Park', lat: 12.9912, lng: 77.7491, kmFromStart: 42.3, wheelchairAccessible: true },
                { name: 'Hopefarm Channasandra', lat: 12.9936, lng: 77.7550, kmFromStart: 42.9, wheelchairAccessible: true },
                { name: 'Whitefield (Kadugodi)', lat: 12.9968, lng: 77.7610, kmFromStart: 43.4, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'METRO-GREEN',
            mode: 'METRO',
            source: 'Madavara (BIEC)',
            destination: 'Silk Institute',
            distanceKm: 33.5,
            baseEstimatedMins: 58,
            trafficMultiplier: 1.0,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:00 AM', lastBus: '11:00 PM', frequencyMins: 6 },
            stops: [
                { name: 'Madavara (BIEC)', lat: 13.0630, lng: 77.4754, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Chikkabidarakallu', lat: 13.0581, lng: 77.4840, kmFromStart: 1.3, wheelchairAccessible: true },
                { name: 'Manjunathanagar', lat: 13.0532, lng: 77.4922, kmFromStart: 2.5, wheelchairAccessible: true },
                { name: 'Nagasandra', lat: 13.0480, lng: 77.5003, kmFromStart: 3.7, wheelchairAccessible: true },
                { name: 'Dasarahalli', lat: 13.0434, lng: 77.5125, kmFromStart: 5.0, wheelchairAccessible: true },
                { name: 'Jalahalli', lat: 13.0394, lng: 77.5197, kmFromStart: 6.2, wheelchairAccessible: true },
                { name: 'Peenya Industry', lat: 13.0363, lng: 77.5254, kmFromStart: 7.4, wheelchairAccessible: true },
                { name: 'Peenya', lat: 13.0329, lng: 77.5335, kmFromStart: 8.5, wheelchairAccessible: true },
                { name: 'Goraguntepalya', lat: 13.0285, lng: 77.5407, kmFromStart: 9.8, wheelchairAccessible: true },
                { name: 'Yeshwanthpur', lat: 13.0238, lng: 77.5504, kmFromStart: 11.1, wheelchairAccessible: true },
                { name: 'Sandal Soap Factory', lat: 13.0147, lng: 77.5540, kmFromStart: 12.2, wheelchairAccessible: true },
                { name: 'Mahalakshmi', lat: 13.0082, lng: 77.5489, kmFromStart: 13.3, wheelchairAccessible: true },
                { name: 'Rajajinagar', lat: 13.0003, lng: 77.5498, kmFromStart: 14.4, wheelchairAccessible: true },
                { name: 'Kuvempu Road', lat: 12.9985, lng: 77.5569, kmFromStart: 15.5, wheelchairAccessible: true },
                { name: 'Srirampura', lat: 12.9965, lng: 77.5633, kmFromStart: 16.5, wheelchairAccessible: true },
                { name: 'Mantri Square Sampige Road', lat: 12.9905, lng: 77.5707, kmFromStart: 17.6, wheelchairAccessible: true },
                { name: 'Majestic (KBS)', lat: 12.9757, lng: 77.5728, kmFromStart: 18.8, wheelchairAccessible: true },
                { name: 'Chickpete', lat: 12.9665, lng: 77.5746, kmFromStart: 19.8, wheelchairAccessible: true },
                { name: 'KR Market', lat: 12.9612, lng: 77.5743, kmFromStart: 20.8, wheelchairAccessible: true },
                { name: 'National College', lat: 12.9505, lng: 77.5736, kmFromStart: 21.9, wheelchairAccessible: true },
                { name: 'Lalbagh', lat: 12.9465, lng: 77.5800, kmFromStart: 22.9, wheelchairAccessible: true },
                { name: 'South End Circle', lat: 12.9383, lng: 77.5801, kmFromStart: 23.9, wheelchairAccessible: true },
                { name: 'Jayanagar', lat: 12.9295, lng: 77.5801, kmFromStart: 24.9, wheelchairAccessible: true },
                { name: 'RV Road (Rashtreeya Vidyalaya)', lat: 12.9214, lng: 77.5801, kmFromStart: 26.0, wheelchairAccessible: true },
                { name: 'Banashankari', lat: 12.9152, lng: 77.5736, kmFromStart: 27.2, wheelchairAccessible: true },
                { name: 'JP Nagar', lat: 12.9074, lng: 77.5732, kmFromStart: 28.4, wheelchairAccessible: true },
                { name: 'Yelachenahalli', lat: 12.8960, lng: 77.5701, kmFromStart: 29.6, wheelchairAccessible: true },
                { name: 'Konanakunte Cross', lat: 12.8845, lng: 77.5622, kmFromStart: 30.7, wheelchairAccessible: true },
                { name: 'Doddakallasandra', lat: 12.8805, lng: 77.5528, kmFromStart: 31.6, wheelchairAccessible: true },
                { name: 'Vajarahalli', lat: 12.8744, lng: 77.5446, kmFromStart: 32.4, wheelchairAccessible: true },
                { name: 'Thalaghattapura', lat: 12.8680, lng: 77.5370, kmFromStart: 33.0, wheelchairAccessible: true },
                { name: 'Silk Institute', lat: 12.8617, lng: 77.5300, kmFromStart: 33.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'METRO-YELLOW',
            mode: 'METRO',
            source: 'RV Road (Rashtreeya Vidyalaya)',
            destination: 'Bommasandra',
            distanceKm: 19.1,
            baseEstimatedMins: 34,
            trafficMultiplier: 1.0,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '11:00 PM', frequencyMins: 8 },
            stops: [
                { name: 'RV Road (Rashtreeya Vidyalaya)', lat: 12.9214, lng: 77.5801, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Ragigudda', lat: 12.9173, lng: 77.5882, kmFromStart: 1.3, wheelchairAccessible: true },
                { name: 'Jayadeva Hospital', lat: 12.9166, lng: 77.5999, kmFromStart: 2.6, wheelchairAccessible: true },
                { name: 'BTM Layout', lat: 12.9166, lng: 77.6101, kmFromStart: 3.9, wheelchairAccessible: true },
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 5.2, wheelchairAccessible: true },
                { name: 'Bommanahalli', lat: 12.9082, lng: 77.6295, kmFromStart: 6.7, wheelchairAccessible: true },
                { name: 'Hongasandra', lat: 12.8998, lng: 77.6345, kmFromStart: 8.0, wheelchairAccessible: true },
                { name: 'Kudlu Gate', lat: 12.8902, lng: 77.6410, kmFromStart: 9.4, wheelchairAccessible: true },
                { name: 'Singasandra', lat: 12.8810, lng: 77.6478, kmFromStart: 10.7, wheelchairAccessible: true },
                { name: 'Hosa Road', lat: 12.8712, lng: 77.6540, kmFromStart: 12.1, wheelchairAccessible: true },
                { name: 'Beratena Agrahara', lat: 12.8602, lng: 77.6598, kmFromStart: 13.5, wheelchairAccessible: true },
                { name: 'Electronic City', lat: 12.8498, lng: 77.6647, kmFromStart: 14.9, wheelchairAccessible: true },
                { name: 'Konappana Agrahara (Infosys)', lat: 12.8421, lng: 77.6695, kmFromStart: 16.1, wheelchairAccessible: true },
                { name: 'Huskur Road', lat: 12.8330, lng: 77.6768, kmFromStart: 17.2, wheelchairAccessible: true },
                { name: 'Hebbagodi', lat: 12.8240, lng: 77.6841, kmFromStart: 18.2, wheelchairAccessible: true },
                { name: 'Bommasandra', lat: 12.8152, lng: 77.6912, kmFromStart: 19.1, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'METRO-PINK',
            mode: 'METRO',
            source: 'Kalena Agrahara',
            destination: 'Nagawara',
            distanceKm: 21.3,
            baseEstimatedMins: 38,
            trafficMultiplier: 1.0,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '11:00 PM', frequencyMins: 8 },
            stops: [
                { name: 'Kalena Agrahara', lat: 12.8698, lng: 77.5902, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Hulimavu', lat: 12.8794, lng: 77.5945, kmFromStart: 1.3, wheelchairAccessible: true },
                { name: 'IIM Bangalore', lat: 12.8959, lng: 77.6019, kmFromStart: 2.6, wheelchairAccessible: true },
                { name: 'JP Nagar 4th Phase', lat: 12.9070, lng: 77.5998, kmFromStart: 3.9, wheelchairAccessible: true },
                { name: 'Jayadeva Hospital', lat: 12.9166, lng: 77.5999, kmFromStart: 5.2, wheelchairAccessible: true },
                { name: 'Tavarekere', lat: 12.9278, lng: 77.6012, kmFromStart: 6.5, wheelchairAccessible: true },
                { name: 'Dairy Circle', lat: 12.9371, lng: 77.6019, kmFromStart: 7.8, wheelchairAccessible: true },
                { name: 'Lakkasandra', lat: 12.9462, lng: 77.6012, kmFromStart: 9.0, wheelchairAccessible: true },
                { name: 'Langford Town', lat: 12.9571, lng: 77.6001, kmFromStart: 10.2, wheelchairAccessible: true },
                { name: 'Rashtriya Military School', lat: 12.9665, lng: 77.6028, kmFromStart: 11.3, wheelchairAccessible: true },
                { name: 'MG Road', lat: 12.9755, lng: 77.6066, kmFromStart: 12.5, wheelchairAccessible: true },
                { name: 'Shivajinagar', lat: 12.9857, lng: 77.6057, kmFromStart: 13.7, wheelchairAccessible: true },
                { name: 'Cantonment Railway Station', lat: 12.9935, lng: 77.5980, kmFromStart: 15.0, wheelchairAccessible: true },
                { name: 'Pottery Town', lat: 13.0018, lng: 77.6088, kmFromStart: 16.3, wheelchairAccessible: true },
                { name: 'Tannery Road', lat: 13.0124, lng: 77.6142, kmFromStart: 17.6, wheelchairAccessible: true },
                { name: 'Venkateshpura', lat: 13.0218, lng: 77.6168, kmFromStart: 18.8, wheelchairAccessible: true },
                { name: 'Kadugondanahalli', lat: 13.0321, lng: 77.6194, kmFromStart: 20.0, wheelchairAccessible: true },
                { name: 'Nagawara', lat: 13.0445, lng: 77.6215, kmFromStart: 21.3, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'METRO-BLUE',
            mode: 'METRO',
            source: 'Central Silk Board',
            destination: 'Kempegowda Int. Airport (BLR)',
            distanceKm: 58.2,
            baseEstimatedMins: 74,
            trafficMultiplier: 1.0,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '04:30 AM', lastBus: '11:45 PM', frequencyMins: 10 },
            stops: [
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'HSR Layout', lat: 12.9142, lng: 77.6380, kmFromStart: 1.8, wheelchairAccessible: true },
                { name: 'Agara Junction', lat: 12.9234, lng: 77.6410, kmFromStart: 3.4, wheelchairAccessible: true },
                { name: 'Iblur', lat: 12.9212, lng: 77.6650, kmFromStart: 5.1, wheelchairAccessible: true },
                { name: 'Bellandur', lat: 12.9304, lng: 77.6784, kmFromStart: 6.8, wheelchairAccessible: true },
                { name: 'Kadubeesanahalli', lat: 12.9410, lng: 77.6945, kmFromStart: 8.6, wheelchairAccessible: true },
                { name: 'Kodibisanahalli', lat: 12.9498, lng: 77.6989, kmFromStart: 10.1, wheelchairAccessible: true },
                { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.7011, kmFromStart: 11.7, wheelchairAccessible: true },
                { name: 'ISRO (ORR)', lat: 12.9688, lng: 77.7002, kmFromStart: 13.2, wheelchairAccessible: true },
                { name: 'Doddanekundi', lat: 12.9765, lng: 77.6985, kmFromStart: 14.8, wheelchairAccessible: true },
                { name: 'DRDO Sports Complex', lat: 12.9845, lng: 77.6970, kmFromStart: 16.4, wheelchairAccessible: true },
                { name: 'Saraswathi Nagar', lat: 12.9922, lng: 77.6962, kmFromStart: 18.0, wheelchairAccessible: true },
                { name: 'KR Puram Railway Station', lat: 13.0001, lng: 77.6955, kmFromStart: 19.8, wheelchairAccessible: true },
                { name: 'Kasturi Nagar', lat: 13.0068, lng: 77.6652, kmFromStart: 21.5, wheelchairAccessible: true },
                { name: 'Horamavu', lat: 13.0185, lng: 77.6562, kmFromStart: 23.2, wheelchairAccessible: true },
                { name: 'HRBR Layout', lat: 13.0218, lng: 77.6442, kmFromStart: 24.8, wheelchairAccessible: true },
                { name: 'Kalyan Nagar', lat: 13.0242, lng: 77.6380, kmFromStart: 26.4, wheelchairAccessible: true },
                { name: 'HBR Layout', lat: 13.0332, lng: 77.6290, kmFromStart: 28.0, wheelchairAccessible: true },
                { name: 'Nagawara', lat: 13.0445, lng: 77.6215, kmFromStart: 29.8, wheelchairAccessible: true },
                { name: 'Veerannapalya', lat: 13.0458, lng: 77.6115, kmFromStart: 31.5, wheelchairAccessible: true },
                { name: 'Kempapura', lat: 13.0432, lng: 77.6030, kmFromStart: 33.0, wheelchairAccessible: true },
                { name: 'Hebbal', lat: 13.0358, lng: 77.5970, kmFromStart: 34.8, wheelchairAccessible: true },
                { name: 'Kodigehalli', lat: 13.0585, lng: 77.5948, kmFromStart: 36.8, wheelchairAccessible: true },
                { name: 'Jakkur Cross', lat: 13.0762, lng: 77.5945, kmFromStart: 39.0, wheelchairAccessible: true },
                { name: 'Yelahanka', lat: 13.1007, lng: 77.5963, kmFromStart: 41.8, wheelchairAccessible: true },
                { name: 'Bagalur Cross', lat: 13.1325, lng: 77.6145, kmFromStart: 46.5, wheelchairAccessible: true },
                { name: 'Bettahalasuru', lat: 13.1538, lng: 77.6308, kmFromStart: 50.0, wheelchairAccessible: true },
                { name: 'Doddajala', lat: 13.1695, lng: 77.6490, kmFromStart: 53.2, wheelchairAccessible: true },
                { name: 'Airport City', lat: 13.1885, lng: 77.6845, kmFromStart: 56.2, wheelchairAccessible: true },
                { name: 'Kempegowda Int. Airport (BLR)', lat: 13.1986, lng: 77.7066, kmFromStart: 58.2, wheelchairAccessible: true }
            ]
        },

        // =====================================================
        // ALL MAJOR BMTC BUS ROUTES & PLACES ACROSS BENGALURU
        // =====================================================
        {
            routeNumber: '500-D',
            mode: 'BMTC',
            source: 'Central Silk Board',
            destination: 'Hebbal',
            distanceKm: 26.5,
            baseEstimatedMins: 58,
            trafficMultiplier: 1.35,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:15 AM', lastBus: '11:30 PM', frequencyMins: 6 },
            stops: [
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'HSR Layout', lat: 12.9142, lng: 77.6380, kmFromStart: 1.8, wheelchairAccessible: true },
                { name: 'Agara Junction', lat: 12.9234, lng: 77.6410, kmFromStart: 3.4, wheelchairAccessible: true },
                { name: 'Iblur', lat: 12.9212, lng: 77.6650, kmFromStart: 5.1, wheelchairAccessible: true },
                { name: 'Bellandur', lat: 12.9304, lng: 77.6784, kmFromStart: 6.8, wheelchairAccessible: true },
                { name: 'Eco Space / Kadubeesanahalli', lat: 12.9365, lng: 77.6880, kmFromStart: 8.2, wheelchairAccessible: true },
                { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.7011, kmFromStart: 11.7, wheelchairAccessible: true },
                { name: 'Karthik Nagar', lat: 12.9712, lng: 77.6990, kmFromStart: 13.5, wheelchairAccessible: true },
                { name: 'Mahadevapura', lat: 12.9890, lng: 77.6960, kmFromStart: 15.8, wheelchairAccessible: true },
                { name: 'KR Puram Railway Station', lat: 13.0012, lng: 77.6961, kmFromStart: 17.5, wheelchairAccessible: true },
                { name: 'Ramamurthy Nagar', lat: 13.0124, lng: 77.6785, kmFromStart: 19.5, wheelchairAccessible: true },
                { name: 'Banaswadi / Kalyan Nagar', lat: 13.0210, lng: 77.6455, kmFromStart: 22.0, wheelchairAccessible: true },
                { name: 'Nagawara / Manyata Tech Park', lat: 13.0445, lng: 77.6215, kmFromStart: 24.0, wheelchairAccessible: true },
                { name: 'Hebbal', lat: 13.0358, lng: 77.5970, kmFromStart: 26.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '335-E',
            mode: 'BMTC',
            source: 'Majestic (KBS)',
            destination: 'Whitefield (Kadugodi)',
            distanceKm: 23.5,
            baseEstimatedMins: 52,
            trafficMultiplier: 1.25,
            serviceStatus: 'DELAYED',
            alertMessage: '10-min delay near Marathahalli / HAL due to peak traffic.',
            schedule: { firstBus: '05:00 AM', lastBus: '11:45 PM', frequencyMins: 8 },
            stops: [
                { name: 'Majestic (KBS)', lat: 12.9767, lng: 77.5713, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Corporation Circle', lat: 12.9675, lng: 77.5867, kmFromStart: 2.2, wheelchairAccessible: true },
                { name: 'Richmond Circle', lat: 12.9665, lng: 77.5985, kmFromStart: 3.6, wheelchairAccessible: true },
                { name: 'MG Road', lat: 12.9738, lng: 77.6095, kmFromStart: 5.5, wheelchairAccessible: true },
                { name: 'Trinity', lat: 12.9730, lng: 77.6170, kmFromStart: 6.8, wheelchairAccessible: true },
                { name: 'Domlur Flyover', lat: 12.9609, lng: 77.6387, kmFromStart: 9.2, wheelchairAccessible: true },
                { name: 'Murugeshpalya', lat: 12.9592, lng: 77.6525, kmFromStart: 11.0, wheelchairAccessible: true },
                { name: 'HAL Main Gate', lat: 12.9581, lng: 77.6650, kmFromStart: 13.0, wheelchairAccessible: false },
                { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.7011, kmFromStart: 16.0, wheelchairAccessible: true },
                { name: 'Kundalahalli Gate', lat: 12.9628, lng: 77.7168, kmFromStart: 17.8, wheelchairAccessible: true },
                { name: 'Brookefield', lat: 12.9685, lng: 77.7215, kmFromStart: 19.0, wheelchairAccessible: true },
                { name: 'ITPL Main Gate', lat: 12.9855, lng: 77.7361, kmFromStart: 20.8, wheelchairAccessible: true },
                { name: 'Hopefarm Junction', lat: 12.9936, lng: 77.7550, kmFromStart: 22.2, wheelchairAccessible: true },
                { name: 'Whitefield (Kadugodi)', lat: 12.9968, lng: 77.7610, kmFromStart: 23.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'KIA-9',
            mode: 'BMTC',
            source: 'Majestic (KBS)',
            destination: 'Kempegowda Int. Airport (BLR)',
            distanceKm: 35.0,
            baseEstimatedMins: 60,
            trafficMultiplier: 1.15,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '24 Hours', lastBus: '24 Hours', frequencyMins: 15 },
            stops: [
                { name: 'Majestic (KBS)', lat: 12.9767, lng: 77.5713, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Shivananda Circle', lat: 12.9858, lng: 77.5812, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'Malleshwaram 18th Cross', lat: 13.0056, lng: 77.5712, kmFromStart: 4.0, wheelchairAccessible: true },
                { name: 'Mekhri Circle', lat: 13.0125, lng: 77.5844, kmFromStart: 5.5, wheelchairAccessible: true },
                { name: 'Hebbal', lat: 13.0358, lng: 77.5970, kmFromStart: 9.5, wheelchairAccessible: true },
                { name: 'Esteem Mall / Kodigehalli', lat: 13.0505, lng: 77.5948, kmFromStart: 12.0, wheelchairAccessible: true },
                { name: 'Jakkur', lat: 13.0762, lng: 77.5945, kmFromStart: 15.0, wheelchairAccessible: true },
                { name: 'Yelahanka Bypass', lat: 13.1007, lng: 77.5963, kmFromStart: 18.0, wheelchairAccessible: true },
                { name: 'Chikkajala', lat: 13.1620, lng: 77.6380, kmFromStart: 26.5, wheelchairAccessible: true },
                { name: 'Kempegowda Int. Airport (BLR)', lat: 13.1986, lng: 77.7066, kmFromStart: 35.0, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'KIA-7A',
            mode: 'BMTC',
            source: 'HSR Layout BDA',
            destination: 'Kempegowda Int. Airport (BLR)',
            distanceKm: 44.0,
            baseEstimatedMins: 75,
            trafficMultiplier: 1.2,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '24 Hours', lastBus: '24 Hours', frequencyMins: 20 },
            stops: [
                { name: 'HSR Layout', lat: 12.9142, lng: 77.6380, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'Koramangala Water Tank', lat: 12.9288, lng: 77.6226, kmFromStart: 4.5, wheelchairAccessible: true },
                { name: 'Koramangala Sony World', lat: 12.9362, lng: 77.6266, kmFromStart: 6.2, wheelchairAccessible: true },
                { name: 'Domlur Flyover', lat: 12.9609, lng: 77.6387, kmFromStart: 9.5, wheelchairAccessible: true },
                { name: 'Indiranagar', lat: 12.9784, lng: 77.6408, kmFromStart: 11.8, wheelchairAccessible: true },
                { name: 'Ulsoor / Halasuru', lat: 12.9815, lng: 77.6285, kmFromStart: 13.5, wheelchairAccessible: true },
                { name: 'Cantonment Railway Station', lat: 12.9935, lng: 77.5980, kmFromStart: 17.5, wheelchairAccessible: true },
                { name: 'Mekhri Circle', lat: 13.0125, lng: 77.5844, kmFromStart: 20.5, wheelchairAccessible: true },
                { name: 'Hebbal', lat: 13.0358, lng: 77.5970, kmFromStart: 23.5, wheelchairAccessible: true },
                { name: 'Kempegowda Int. Airport (BLR)', lat: 13.1986, lng: 77.7066, kmFromStart: 44.0, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '356-CW',
            mode: 'BMTC',
            source: 'Majestic (KBS)',
            destination: 'Electronic City (Infosys Gate)',
            distanceKm: 21.5,
            baseEstimatedMins: 48,
            trafficMultiplier: 1.3,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:15 AM', lastBus: '11:30 PM', frequencyMins: 10 },
            stops: [
                { name: 'Majestic (KBS)', lat: 12.9767, lng: 77.5713, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Corporation Circle', lat: 12.9675, lng: 77.5867, kmFromStart: 2.2, wheelchairAccessible: true },
                { name: 'Shantinagar Bus Station', lat: 12.9554, lng: 77.5947, kmFromStart: 4.0, wheelchairAccessible: true },
                { name: 'Adugodi', lat: 12.9422, lng: 77.6088, kmFromStart: 6.0, wheelchairAccessible: true },
                { name: 'St. Johns Hospital', lat: 12.9296, lng: 77.6208, kmFromStart: 7.8, wheelchairAccessible: true },
                { name: 'Madiwala', lat: 12.9226, lng: 77.6174, kmFromStart: 9.0, wheelchairAccessible: true },
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 10.2, wheelchairAccessible: true },
                { name: 'Bommanahalli', lat: 12.9082, lng: 77.6295, kmFromStart: 12.0, wheelchairAccessible: true },
                { name: 'Kudlu Gate', lat: 12.8902, lng: 77.6410, kmFromStart: 14.5, wheelchairAccessible: true },
                { name: 'Singasandra', lat: 12.8810, lng: 77.6478, kmFromStart: 16.0, wheelchairAccessible: true },
                { name: 'Hosa Road', lat: 12.8712, lng: 77.6540, kmFromStart: 17.5, wheelchairAccessible: true },
                { name: 'Electronic City', lat: 12.8498, lng: 77.6647, kmFromStart: 20.0, wheelchairAccessible: true },
                { name: 'Konappana Agrahara (Infosys)', lat: 12.8421, lng: 77.6695, kmFromStart: 21.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '365-J',
            mode: 'BMTC',
            source: 'Majestic (KBS)',
            destination: 'Bannerghatta National Park',
            distanceKm: 23.0,
            baseEstimatedMins: 52,
            trafficMultiplier: 1.2,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '10:30 PM', frequencyMins: 12 },
            stops: [
                { name: 'Majestic (KBS)', lat: 12.9767, lng: 77.5713, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'KR Market', lat: 12.9612, lng: 77.5743, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'Lalbagh', lat: 12.9465, lng: 77.5800, kmFromStart: 4.0, wheelchairAccessible: true },
                { name: 'Jayanagar 4th Block', lat: 12.9279, lng: 77.5834, kmFromStart: 6.5, wheelchairAccessible: true },
                { name: 'Jayadeva Hospital', lat: 12.9166, lng: 77.5999, kmFromStart: 8.8, wheelchairAccessible: true },
                { name: 'Bilekahalli', lat: 12.9012, lng: 77.6015, kmFromStart: 10.6, wheelchairAccessible: true },
                { name: 'IIM Bangalore', lat: 12.8959, lng: 77.6019, kmFromStart: 11.4, wheelchairAccessible: true },
                { name: 'Hulimavu', lat: 12.8794, lng: 77.5945, kmFromStart: 13.5, wheelchairAccessible: true },
                { name: 'Meenakshi Mall', lat: 12.8758, lng: 77.5955, kmFromStart: 14.2, wheelchairAccessible: true },
                { name: 'Gottigere', lat: 12.8567, lng: 77.5892, kmFromStart: 16.5, wheelchairAccessible: true },
                { name: 'Bannerghatta National Park', lat: 12.8005, lng: 77.5777, kmFromStart: 23.0, wheelchairAccessible: false }
            ]
        },
        {
            routeNumber: '201-R',
            mode: 'BMTC',
            source: 'Banashankari',
            destination: 'Indiranagar',
            distanceKm: 17.5,
            baseEstimatedMins: 42,
            trafficMultiplier: 1.25,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:45 AM', lastBus: '11:00 PM', frequencyMins: 10 },
            stops: [
                { name: 'Banashankari', lat: 12.9152, lng: 77.5736, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Jayanagar', lat: 12.9295, lng: 77.5801, kmFromStart: 2.2, wheelchairAccessible: true },
                { name: 'JP Nagar 3rd Phase', lat: 12.9125, lng: 77.5925, kmFromStart: 4.5, wheelchairAccessible: true },
                { name: 'BTM Layout', lat: 12.9166, lng: 77.6101, kmFromStart: 6.5, wheelchairAccessible: true },
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 8.2, wheelchairAccessible: true },
                { name: 'Koramangala Sony World', lat: 12.9362, lng: 77.6266, kmFromStart: 10.5, wheelchairAccessible: true },
                { name: 'Ejipura', lat: 12.9442, lng: 77.6305, kmFromStart: 11.8, wheelchairAccessible: true },
                { name: 'Domlur Flyover', lat: 12.9609, lng: 77.6387, kmFromStart: 14.5, wheelchairAccessible: true },
                { name: 'Indiranagar', lat: 12.9784, lng: 77.6408, kmFromStart: 17.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '401-K',
            mode: 'BMTC',
            source: 'Kengeri Bus Terminal',
            destination: 'Yelahanka',
            distanceKm: 34.0,
            baseEstimatedMins: 68,
            trafficMultiplier: 1.25,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '10:45 PM', frequencyMins: 12 },
            stops: [
                { name: 'Kengeri Bus Terminal', lat: 12.9147, lng: 77.4878, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Nayandahalli', lat: 12.9417, lng: 77.5252, kmFromStart: 5.5, wheelchairAccessible: true },
                { name: 'Vijayanagar', lat: 12.9709, lng: 77.5374, kmFromStart: 9.2, wheelchairAccessible: true },
                { name: 'Rajajinagar', lat: 13.0003, lng: 77.5498, kmFromStart: 13.0, wheelchairAccessible: true },
                { name: 'Yeshwanthpur', lat: 13.0238, lng: 77.5504, kmFromStart: 16.5, wheelchairAccessible: true },
                { name: 'Mathikere', lat: 13.0335, lng: 77.5592, kmFromStart: 18.2, wheelchairAccessible: true },
                { name: 'BEL Circle', lat: 13.0472, lng: 77.5608, kmFromStart: 20.8, wheelchairAccessible: true },
                { name: 'Vidyaranyapura', lat: 13.0790, lng: 77.5590, kmFromStart: 26.5, wheelchairAccessible: true },
                { name: 'Yelahanka', lat: 13.1007, lng: 77.5963, kmFromStart: 34.0, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '252-E',
            mode: 'BMTC',
            source: 'KR Market',
            destination: 'Peenya 2nd Stage',
            distanceKm: 16.0,
            baseEstimatedMins: 40,
            trafficMultiplier: 1.2,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '11:00 PM', frequencyMins: 10 },
            stops: [
                { name: 'KR Market', lat: 12.9612, lng: 77.5743, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Majestic (KBS)', lat: 12.9767, lng: 77.5713, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'Okalipuram', lat: 12.9825, lng: 77.5620, kmFromStart: 3.5, wheelchairAccessible: true },
                { name: 'Srirampura', lat: 12.9965, lng: 77.5633, kmFromStart: 5.2, wheelchairAccessible: true },
                { name: 'Malleshwaram 8th Cross', lat: 13.0005, lng: 77.5710, kmFromStart: 6.5, wheelchairAccessible: true },
                { name: 'Yeshwanthpur', lat: 13.0238, lng: 77.5504, kmFromStart: 10.0, wheelchairAccessible: true },
                { name: 'Peenya', lat: 13.0329, lng: 77.5335, kmFromStart: 12.5, wheelchairAccessible: true },
                { name: 'Peenya 2nd Stage', lat: 13.0255, lng: 77.5150, kmFromStart: 16.0, wheelchairAccessible: false }
            ]
        },
        {
            routeNumber: '500-CA',
            mode: 'BMTC',
            source: 'Banashankari',
            destination: 'ITPL Main Gate',
            distanceKm: 28.5,
            baseEstimatedMins: 62,
            trafficMultiplier: 1.3,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '11:00 PM', frequencyMins: 10 },
            stops: [
                { name: 'Banashankari', lat: 12.9152, lng: 77.5736, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'JP Nagar', lat: 12.9074, lng: 77.5732, kmFromStart: 2.0, wheelchairAccessible: true },
                { name: 'BTM Layout', lat: 12.9166, lng: 77.6101, kmFromStart: 6.2, wheelchairAccessible: true },
                { name: 'Central Silk Board', lat: 12.9177, lng: 77.6238, kmFromStart: 8.0, wheelchairAccessible: true },
                { name: 'Agara Junction', lat: 12.9234, lng: 77.6410, kmFromStart: 11.2, wheelchairAccessible: true },
                { name: 'Bellandur', lat: 12.9304, lng: 77.6784, kmFromStart: 14.8, wheelchairAccessible: true },
                { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.7011, kmFromStart: 19.5, wheelchairAccessible: true },
                { name: 'Brookefield', lat: 12.9685, lng: 77.7215, kmFromStart: 23.0, wheelchairAccessible: true },
                { name: 'ITPL Main Gate', lat: 12.9855, lng: 77.7361, kmFromStart: 28.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: '290-E',
            mode: 'BMTC',
            source: 'Shivajinagar Bus Station',
            destination: 'Yelahanka Satellite Town',
            distanceKm: 19.5,
            baseEstimatedMins: 44,
            trafficMultiplier: 1.2,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '05:30 AM', lastBus: '11:15 PM', frequencyMins: 10 },
            stops: [
                { name: 'Shivajinagar', lat: 12.9857, lng: 77.6057, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: 'Cantonment Railway Station', lat: 12.9935, lng: 77.5980, kmFromStart: 1.8, wheelchairAccessible: true },
                { name: 'RT Nagar', lat: 13.0218, lng: 77.5960, kmFromStart: 5.5, wheelchairAccessible: true },
                { name: 'Hebbal', lat: 13.0358, lng: 77.5970, kmFromStart: 8.0, wheelchairAccessible: true },
                { name: 'Sahakara Nagar', lat: 13.0630, lng: 77.5910, kmFromStart: 11.5, wheelchairAccessible: true },
                { name: 'Yelahanka', lat: 13.1007, lng: 77.5963, kmFromStart: 16.5, wheelchairAccessible: true },
                { name: 'Yelahanka Satellite Town', lat: 13.0975, lng: 77.5815, kmFromStart: 19.5, wheelchairAccessible: true }
            ]
        },
        {
            routeNumber: 'MF-1',
            mode: 'BMTC',
            source: 'Indiranagar',
            destination: 'Bagmane Tech Park (CV Raman Nagar)',
            distanceKm: 6.5,
            baseEstimatedMins: 18,
            trafficMultiplier: 1.15,
            serviceStatus: 'ON_TIME',
            schedule: { firstBus: '06:30 AM', lastBus: '10:30 PM', frequencyMins: 8 },
            stops: [
                { name: 'Indiranagar', lat: 12.9784, lng: 77.6408, kmFromStart: 0.0, wheelchairAccessible: true },
                { name: '100 Feet Road Indiranagar', lat: 12.9742, lng: 77.6410, kmFromStart: 1.0, wheelchairAccessible: true },
                { name: 'Jeevanbhimanagar', lat: 12.9655, lng: 77.6540, kmFromStart: 2.8, wheelchairAccessible: true },
                { name: 'CV Raman Nagar', lat: 12.9845, lng: 77.6615, kmFromStart: 4.8, wheelchairAccessible: true },
                { name: 'Bagmane Tech Park', lat: 12.9782, lng: 77.6602, kmFromStart: 6.5, wheelchairAccessible: true }
            ]
        }
    ]);

    // Map routeNumber -> _id for clean vehicle assignment
    const routeByNum = new Map(createdRoutes.map(r => [r.routeNumber, r]));

    await Bus.create([
        // Metro Trains (All 5 Lines)
        {
            busNumber: 'BMRCL-P-08',
            vehicleType: 'Namma Metro Purple Line (6-Coach)',
            routeId: routeByNum.get('METRO-PURPLE')._id,
            driverName: 'Automated CBTC / Pilot',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 410,
            wheelchairAccessible: true,
            lat: 12.9784,
            lng: 77.6408,
            currentStopIndex: 21
        },
        {
            busNumber: 'BMRCL-P-14',
            vehicleType: 'Namma Metro Purple Line (6-Coach)',
            routeId: routeByNum.get('METRO-PURPLE')._id,
            driverName: 'Automated CBTC / Pilot',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 280,
            wheelchairAccessible: true,
            lat: 12.9757,
            lng: 77.5728,
            currentStopIndex: 14
        },
        {
            busNumber: 'BMRCL-G-04',
            vehicleType: 'Namma Metro Green Line (6-Coach)',
            routeId: routeByNum.get('METRO-GREEN')._id,
            driverName: 'Automated CBTC / Pilot',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 320,
            wheelchairAccessible: true,
            lat: 12.9757,
            lng: 77.5728,
            currentStopIndex: 16
        },
        {
            busNumber: 'BMRCL-Y-02',
            vehicleType: 'Namma Metro Yellow Line (Driverless)',
            routeId: routeByNum.get('METRO-YELLOW')._id,
            driverName: 'CBTC Driverless',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 290,
            wheelchairAccessible: true,
            lat: 12.9177,
            lng: 77.6238,
            currentStopIndex: 4
        },
        {
            busNumber: 'BMRCL-PK-01',
            vehicleType: 'Namma Metro Pink Line (6-Coach)',
            routeId: routeByNum.get('METRO-PINK')._id,
            driverName: 'Automated CBTC / Pilot',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 240,
            wheelchairAccessible: true,
            lat: 12.9755,
            lng: 77.6066,
            currentStopIndex: 10
        },
        {
            busNumber: 'BMRCL-B-03',
            vehicleType: 'Namma Metro Blue Line Airport Express',
            routeId: routeByNum.get('METRO-BLUE')._id,
            driverName: 'Automated CBTC / Pilot',
            driverPhone: '1800-425-12345',
            capacity: 950,
            currentOccupancy: 210,
            wheelchairAccessible: true,
            lat: 13.0001,
            lng: 77.6955,
            currentStopIndex: 12
        },

        // BMTC Fleet Across All Routes
        {
            busNumber: 'KA-57-F-1842',
            vehicleType: 'BMTC Vajra Volvo AC (Low-Floor)',
            routeId: routeByNum.get('500-D')._id,
            driverName: 'Suresh Babu',
            driverPhone: '+91 98450 22334',
            capacity: 45,
            currentOccupancy: 34,
            wheelchairAccessible: true,
            lat: 12.9177,
            lng: 77.6238,
            currentStopIndex: 0
        },
        {
            busNumber: 'KA-01-FA-4410',
            vehicleType: 'BMTC Non-AC Sarige',
            routeId: routeByNum.get('500-D')._id,
            driverName: 'Manjunath N',
            driverPhone: '+91 98450 33445',
            capacity: 55,
            currentOccupancy: 18,
            wheelchairAccessible: false,
            lat: 12.9304,
            lng: 77.6784,
            currentStopIndex: 4
        },
        {
            busNumber: 'KA-57-F-2901',
            vehicleType: 'BMTC Switch Electric Low-Floor',
            routeId: routeByNum.get('335-E')._id,
            driverName: 'Prakash Gowda',
            driverPhone: '+91 98450 44556',
            capacity: 40,
            currentOccupancy: 28,
            wheelchairAccessible: true,
            lat: 12.9738,
            lng: 77.6095,
            currentStopIndex: 3
        },
        {
            busNumber: 'KA-57-F-3318',
            vehicleType: 'BMTC Vajra Volvo AC (Low-Floor)',
            routeId: routeByNum.get('335-E')._id,
            driverName: 'Kiran Kumar',
            driverPhone: '+91 98450 66771',
            capacity: 45,
            currentOccupancy: 21,
            wheelchairAccessible: true,
            lat: 12.9609,
            lng: 77.6387,
            currentStopIndex: 5
        },
        {
            busNumber: 'KA-57-F-9012',
            vehicleType: 'BMTC Vayu Vajra Airport AC',
            routeId: routeByNum.get('KIA-9')._id,
            driverName: 'Venkatesh R',
            driverPhone: '+91 98450 55668',
            capacity: 42,
            currentOccupancy: 14,
            wheelchairAccessible: true,
            lat: 13.0358,
            lng: 77.5970,
            currentStopIndex: 4
        },
        {
            busNumber: 'KA-57-F-9045',
            vehicleType: 'BMTC Vayu Vajra Airport AC',
            routeId: routeByNum.get('KIA-7A')._id,
            driverName: 'Raghavendra S',
            driverPhone: '+91 98450 77882',
            capacity: 42,
            currentOccupancy: 16,
            wheelchairAccessible: true,
            lat: 12.9177,
            lng: 77.6238,
            currentStopIndex: 1
        },
        {
            busNumber: 'KA-57-F-5520',
            vehicleType: 'BMTC Vajra Volvo AC (Low-Floor)',
            routeId: routeByNum.get('356-CW')._id,
            driverName: 'Mahesh H',
            driverPhone: '+91 98450 88993',
            capacity: 45,
            currentOccupancy: 31,
            wheelchairAccessible: true,
            lat: 12.9177,
            lng: 77.6238,
            currentStopIndex: 6
        },
        {
            busNumber: 'KA-01-FA-7102',
            vehicleType: 'BMTC Non-AC Sarige',
            routeId: routeByNum.get('365-J')._id,
            driverName: 'Lokesh P',
            driverPhone: '+91 98450 99004',
            capacity: 55,
            currentOccupancy: 24,
            wheelchairAccessible: false,
            lat: 12.9279,
            lng: 77.5834,
            currentStopIndex: 3
        },
        {
            busNumber: 'KA-57-F-6104',
            vehicleType: 'BMTC Switch Electric Low-Floor',
            routeId: routeByNum.get('201-R')._id,
            driverName: 'Nagaraj K',
            driverPhone: '+91 98450 11005',
            capacity: 40,
            currentOccupancy: 19,
            wheelchairAccessible: true,
            lat: 12.9362,
            lng: 77.6266,
            currentStopIndex: 5
        },
        {
            busNumber: 'KA-01-FA-8230',
            vehicleType: 'BMTC Non-AC Sarige',
            routeId: routeByNum.get('401-K')._id,
            driverName: 'Harish V',
            driverPhone: '+91 98450 22006',
            capacity: 55,
            currentOccupancy: 29,
            wheelchairAccessible: false,
            lat: 13.0238,
            lng: 77.5504,
            currentStopIndex: 4
        },
        {
            busNumber: 'KA-01-FA-3190',
            vehicleType: 'BMTC Non-AC Sarige',
            routeId: routeByNum.get('252-E')._id,
            driverName: 'Ravi Kumar',
            driverPhone: '+91 98450 33007',
            capacity: 55,
            currentOccupancy: 27,
            wheelchairAccessible: false,
            lat: 12.9767,
            lng: 77.5713,
            currentStopIndex: 1
        },
        {
            busNumber: 'KA-57-F-4821',
            vehicleType: 'BMTC Vajra Volvo AC (Low-Floor)',
            routeId: routeByNum.get('500-CA')._id,
            driverName: 'Siddharth M',
            driverPhone: '+91 98450 44008',
            capacity: 45,
            currentOccupancy: 33,
            wheelchairAccessible: true,
            lat: 12.9304,
            lng: 77.6784,
            currentStopIndex: 5
        },
        {
            busNumber: 'KA-57-F-1129',
            vehicleType: 'BMTC Switch Electric Low-Floor',
            routeId: routeByNum.get('290-E')._id,
            driverName: 'Basavaraj T',
            driverPhone: '+91 98450 55009',
            capacity: 40,
            currentOccupancy: 17,
            wheelchairAccessible: true,
            lat: 13.0358,
            lng: 77.5970,
            currentStopIndex: 3
        },
        {
            busNumber: 'KA-57-EV-0042',
            vehicleType: 'BMTC Metro Feeder Electric AC',
            routeId: routeByNum.get('MF-1')._id,
            driverName: 'Deepak S',
            driverPhone: '+91 98450 66010',
            capacity: 32,
            currentOccupancy: 12,
            wheelchairAccessible: true,
            lat: 12.9784,
            lng: 77.6408,
            currentStopIndex: 0
        }
    ]);

    await Notification.create([
        {
            category: 'DELAY',
            title: 'ORR / HAL Traffic Advisory (Route 335-E)',
            message: 'Simulated Live Feed: 10-minute congestion delay near HAL Main Gate. AI Optimizer suggests Purple Line Metro from MG Road to KR Puram.'
        },
        {
            category: 'REMINDER',
            title: 'All 5 Namma Metro Lines & BMTC Network Active',
            message: 'Online QR booking is active for Purple, Green, Yellow, Pink & Blue Metro lines plus BMTC Vajra AC, Vayu Vajra, Electric & Sarige buses.'
        }
    ]);

    console.log('Bengaluru Transit Database Seeded Successfully!');
    process.exit();
};

seedData();
