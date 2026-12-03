import type { LocationCategory, PathwayType } from '../../src/types/campus.ts';

export interface SeedLocation {
  key: string;
  name: string;
  code: string;
  category: LocationCategory;
  description: string;
  coordinates: { lat: number; lng: number };
  facilities: string[];
  isAccessible: boolean;
  openHours: string;
  floorCount: number;
}

export interface SeedPath {
  fromKey: string;
  toKey: string;
  distance: number;
  isBidirectional: boolean;
  isAccessible: boolean;
  pathwayType: PathwayType;
  surfaceNote: string;
}

/**
 * PES Institute of Technology and Management (PESITM), Shivamogga, Karnataka
 * Campus Location: NH 206, Sagar Road, Kote Gangur, Shivamogga - 577204 (~13.961° N, 75.509° E)
 * 49-acre campus modeled as a weighted graph for Dijkstra shortest-path routing.
 */
export const SEED_LOCATIONS: SeedLocation[] = [
  {
    key: 'main-gate',
    name: 'Main Gate (NH 206 Sagar Road)',
    code: 'GATE-01',
    category: 'Gate',
    description:
      'Primary PESITM campus entrance on NH 206 Sagar Road, Kote Gangur, featuring security check-in, visitor pass kiosk, and campus shuttle stop.',
    coordinates: { lat: 13.9598, lng: 75.5082 },
    facilities: ['24/7 Security Desk', 'Visitor Pass Counter', 'Campus Shuttle Stop', 'Directory Board'],
    isAccessible: true,
    openHours: '24 Hours',
    floorCount: 1,
  },
  {
    key: 'parking-area',
    name: 'Parking Area & Bus Bay',
    code: 'PARK-01',
    category: 'Parking',
    description:
      'Dedicated student and faculty two-wheeler/four-wheeler parking zone and fleet bay for college buses serving Shivamogga and Bhadravathi.',
    coordinates: { lat: 13.9601, lng: 75.5074 },
    facilities: ['College Bus Fleet Bay', 'Accessible Parking', 'Two-Wheeler Shed', 'Security Booth'],
    isAccessible: true,
    openHours: '06:30 AM - 09:30 PM',
    floorCount: 1,
  },
  {
    key: 'admin-block',
    name: 'Administrative Block',
    code: 'ADM-01',
    category: 'Administration',
    description:
      'Main PESITM administration wing housing the Principal Office, Admissions Cell, Registrar, Examination Section, and Placement & Training Cell.',
    coordinates: { lat: 13.9607, lng: 75.5085 },
    facilities: ['Principal Office', 'Admissions Desk', 'Placement Cell', 'Elevator Access', 'Reception Lounge'],
    isAccessible: true,
    openHours: '08:30 AM - 05:30 PM',
    floorCount: 3,
  },
  {
    key: 'library',
    name: 'Central Library',
    code: 'LIB-01',
    category: 'Facility',
    description:
      'Central Library and Information Center equipped with engineering textbooks, IEEE & technical journals, digital e-library nodes, and quiet reading halls.',
    coordinates: { lat: 13.9612, lng: 75.5093 },
    facilities: ['Digital E-Library', 'Reference Reading Hall', 'Journal Archives', 'Ramp & Lift', 'Reprography'],
    isAccessible: true,
    openHours: '08:00 AM - 08:30 PM',
    floorCount: 3,
  },
  {
    key: 'cs-dept',
    name: 'Computer Science Department',
    code: 'CSE-01',
    category: 'Academic',
    description:
      'Academic wing for Computer Science & Engineering (CSE), Information Science (ISE), and AI & Data Science classrooms, seminar halls, and faculty cabins.',
    coordinates: { lat: 13.9618, lng: 75.5086 },
    facilities: ['CSE & ISE Classrooms', 'AI & ML Seminar Hall', 'Faculty Cabins', 'Campus Wi-Fi', 'Elevator'],
    isAccessible: true,
    openHours: '08:30 AM - 06:00 PM',
    floorCount: 4,
  },
  {
    key: 'electronics-dept',
    name: 'Electronics Department',
    code: 'ECE-01',
    category: 'Academic',
    description:
      'Department of Electronics & Communication (ECE) and Electrical & Electronics Engineering (EEE) with VLSI, IoT, and embedded systems laboratories.',
    coordinates: { lat: 13.9620, lng: 75.5098 },
    facilities: ['VLSI & Embedded Lab', 'EEE Machines Lab', 'Signal Processing Studio', 'Ramp Access'],
    isAccessible: true,
    openHours: '08:30 AM - 06:00 PM',
    floorCount: 3,
  },
  {
    key: 'computer-lab',
    name: 'Computer Laboratory',
    code: 'CLAB-01',
    category: 'Academic',
    description:
      'Centralized high-speed computing center supporting programming labs, project development sprints, and online technical assessments.',
    coordinates: { lat: 13.9624, lng: 75.5091 },
    facilities: ['High-Speed Workstations', 'Fiber Internet', 'Project Lab Wing', 'Technical Support Desk'],
    isAccessible: true,
    openHours: '08:30 AM - 07:30 PM',
    floorCount: 2,
  },
  {
    key: 'canteen',
    name: 'Canteen & Food Court',
    code: 'CAFE-01',
    category: 'Facility',
    description:
      'Hygienic campus cafeteria serving South Indian, North Indian, snacks, and beverages with shaded outdoor seating.',
    coordinates: { lat: 13.9610, lng: 75.5103 },
    facilities: ['Hot Meals & Snacks', 'Coffee & Refreshments', 'Drinking Water', 'Step-Free Dining Area'],
    isAccessible: true,
    openHours: '07:30 AM - 07:30 PM',
    floorCount: 1,
  },
  {
    key: 'auditorium',
    name: 'Prerana Auditorium',
    code: 'AUD-01',
    category: 'Facility',
    description:
      'Prerana Convention Hall & Main Auditorium hosting technical symposia, cultural fests, orientation sessions, and campus recruitment drives.',
    coordinates: { lat: 13.9602, lng: 75.5099 },
    facilities: ['Main Convention Hall', 'Acoustic Sound System', 'Green Rooms', 'Wheelchair Seating', 'First Aid'],
    isAccessible: true,
    openHours: '08:30 AM - 08:30 PM',
    floorCount: 2,
  },
  {
    key: 'sports-ground',
    name: 'Sports Ground & Gym',
    code: 'SPRT-01',
    category: 'Recreation',
    description:
      'Outdoor cricket ground, football field, basketball and volleyball courts alongside indoor games (chess, carrom, table tennis) and gymnasium.',
    coordinates: { lat: 13.9617, lng: 75.5112 },
    facilities: ['Cricket & Football Field', 'Basketball & Volleyball Courts', 'Campus Gymnasium', 'Indoor Games Hall'],
    isAccessible: true,
    openHours: '06:00 AM - 08:00 PM',
    floorCount: 1,
  },
  {
    key: 'mech-civil-mba',
    name: 'Mechanical, Civil & MBA Block',
    code: 'MCB-01',
    category: 'Academic',
    description:
      'Academic and workshop complex housing Mechanical Engineering, Civil Engineering laboratories, CAD/CAM suites, and the MBA department.',
    coordinates: { lat: 13.9626, lng: 75.5105 },
    facilities: ['Mechanical Workshops', 'Civil Testing Lab', 'MBA Lecture Halls', 'Ramp Access'],
    isAccessible: true,
    openHours: '08:30 AM - 06:00 PM',
    floorCount: 3,
  },
  {
    key: 'hostel-complex',
    name: 'Hostel Complex (Boys & Girls)',
    code: 'HSTL-01',
    category: 'Facility',
    description:
      'On-campus residential hostels for boys and girls with 24/7 security, CCTV surveillance, Wi-Fi study rooms, and attached vegetarian dining mess.',
    coordinates: { lat: 13.9631, lng: 75.5095 },
    facilities: ['Boys & Girls Hostels', 'Vegetarian Mess', 'Wi-Fi Study Rooms', '24/7 Security & Wardens'],
    isAccessible: true,
    openHours: '24 Hours (Residents)',
    floorCount: 4,
  },
];

/**
 * Weighted campus walkway graph edges across PESITM Shivamogga.
 * Mixes direct stair shortcuts (isAccessible: false) and step-free ramp/paved corridors (isAccessible: true)
 * so toggling "Step-free accessible route only" demonstrates live Dijkstra re-routing.
 */
export const SEED_PATHS: SeedPath[] = [
  {
    fromKey: 'main-gate',
    toKey: 'parking-area',
    distance: 110,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Flat asphalt driveway along NH 206 frontage',
  },
  {
    fromKey: 'main-gate',
    toKey: 'admin-block',
    distance: 105,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Main shaded entrance avenue',
  },
  {
    fromKey: 'main-gate',
    toKey: 'auditorium',
    distance: 190,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'South lawn walkway toward Prerana Convention Hall',
  },
  {
    fromKey: 'parking-area',
    toKey: 'admin-block',
    distance: 140,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'ramp_route',
    surfaceNote: 'Accessible pedestrian ramp from bus bay',
  },
  {
    fromKey: 'admin-block',
    toKey: 'library',
    distance: 120,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'covered_corridor',
    surfaceNote: 'Covered academic arcade to Central Library',
  },
  {
    fromKey: 'admin-block',
    toKey: 'cs-dept',
    distance: 135,
    isBidirectional: true,
    isAccessible: false,
    pathwayType: 'stair_access',
    surfaceNote: 'Direct courtyard stone steps to CSE wing',
  },
  {
    fromKey: 'admin-block',
    toKey: 'auditorium',
    distance: 165,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'East plaza pathway',
  },
  {
    fromKey: 'library',
    toKey: 'cs-dept',
    distance: 105,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'ramp_route',
    surfaceNote: 'Step-free ramp through central quad',
  },
  {
    fromKey: 'library',
    toKey: 'electronics-dept',
    distance: 115,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'covered_corridor',
    surfaceNote: 'Covered corridor to ECE & EEE wing',
  },
  {
    fromKey: 'library',
    toKey: 'canteen',
    distance: 120,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Central lawn footpath to Food Court',
  },
  {
    fromKey: 'library',
    toKey: 'auditorium',
    distance: 130,
    isBidirectional: true,
    isAccessible: false,
    pathwayType: 'stair_access',
    surfaceNote: 'Amphitheater terrace steps beside auditorium',
  },
  {
    fromKey: 'cs-dept',
    toKey: 'computer-lab',
    distance: 90,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'covered_corridor',
    surfaceNote: 'Level skyway corridor to Computing Center',
  },
  {
    fromKey: 'cs-dept',
    toKey: 'electronics-dept',
    distance: 135,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Engineering courtyard walkway',
  },
  {
    fromKey: 'electronics-dept',
    toKey: 'computer-lab',
    distance: 95,
    isBidirectional: true,
    isAccessible: false,
    pathwayType: 'stair_access',
    surfaceNote: 'North wing stairwell passage',
  },
  {
    fromKey: 'electronics-dept',
    toKey: 'mech-civil-mba',
    distance: 105,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Level walkway to Mechanical & MBA wing',
  },
  {
    fromKey: 'electronics-dept',
    toKey: 'canteen',
    distance: 130,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Tree-lined east walkway',
  },
  {
    fromKey: 'computer-lab',
    toKey: 'hostel-complex',
    distance: 95,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'North residential footpath',
  },
  {
    fromKey: 'mech-civil-mba',
    toKey: 'hostel-complex',
    distance: 125,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Walkway past workshop courtyard',
  },
  {
    fromKey: 'mech-civil-mba',
    toKey: 'sports-ground',
    distance: 130,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Direct athletics lane to Sports Complex',
  },
  {
    fromKey: 'canteen',
    toKey: 'auditorium',
    distance: 110,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'ramp_route',
    surfaceNote: 'Accessible plaza ramp behind cafeteria',
  },
  {
    fromKey: 'canteen',
    toKey: 'sports-ground',
    distance: 130,
    isBidirectional: true,
    isAccessible: true,
    pathwayType: 'paved_walkway',
    surfaceNote: 'Pedestrian path to sports pavilion',
  },
];
